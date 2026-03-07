import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.nn.functional as F
from sklearn.preprocessing import StandardScaler, RobustScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

class RoPE(nn.Module):
    def __init__(self, d):
        super().__init__()
        self.register_buffer('inv', 1.0 / (10000 ** (torch.arange(0, d, 2).float() / d)))
    def forward(self, x):
        S = x.shape[2]
        t = torch.arange(S, device=x.device).float()
        f = torch.outer(t, self.inv)
        e = torch.cat([f, f], -1)
        rot = lambda v: torch.cat([-v[..., v.shape[-1]//2:], v[..., :v.shape[-1]//2]], -1)
        return x * e.cos()[None, None] + rot(x) * e.sin()[None, None]

class MHSA(nn.Module):
    def __init__(self, d, nh, dr=0.1):
        super().__init__()
        self.nh = nh; self.hd = d // nh; self.sc = self.hd ** -0.5
        self.qkv = nn.Linear(d, 3*d, bias=False)
        self.out = nn.Linear(d, d, bias=False)
        self.drop = nn.Dropout(dr)
        self.rope = RoPE(self.hd)
    def forward(self, x):
        B, S, D = x.shape
        qkv = self.qkv(x).reshape(B, S, 3, self.nh, self.hd).permute(2, 0, 3, 1, 4)
        q, k, v = qkv.unbind(0)
        q = self.rope(q); k = self.rope(k)
        a = F.softmax((q @ k.transpose(-2,-1)) * self.sc, -1)
        return self.drop(self.out((self.drop(a) @ v).transpose(1,2).reshape(B,S,D)))

class FFN(nn.Module):
    def __init__(self, d, ff, dr=0.1):
        super().__init__()
        self.g = nn.Linear(d, ff, bias=False); self.v = nn.Linear(d, ff, bias=False)
        self.p = nn.Linear(ff, d, bias=False); self.d = nn.Dropout(dr)
    def forward(self, x):
        return self.d(self.p(F.silu(self.g(x)) * self.v(x)))

class TBlock(nn.Module):
    def __init__(self, d, nh, ff, dr=0.1, dp=0.0):
        super().__init__()
        self.n1 = nn.LayerNorm(d); self.n2 = nn.LayerNorm(d)
        self.attn = MHSA(d, nh, dr); self.ffn = FFN(d, ff, dr); self.dp = dp
    def _drop(self, x):
        if not self.training or self.dp == 0: return x
        return x * (torch.rand(x.size(0),1,1,device=x.device) >= self.dp) / (1-self.dp+1e-6)
    def forward(self, x):
        x = x + self._drop(self.attn(self.n1(x)))
        x = x + self._drop(self.ffn(self.n2(x)))
        return x

class ForecastTransformer(nn.Module):
    def __init__(self, in_dim, seq, d=96, nh=4, ff=192, nl=2, dr=0.12):
        super().__init__()
        self.d = d
        self.proj = nn.Sequential(nn.Linear(in_dim,d), nn.LayerNorm(d), nn.Dropout(dr))
        self.cnn  = nn.Sequential(
            nn.Conv1d(d,d,3,padding=1,groups=d), nn.Conv1d(d,d,1),
            nn.GELU(), nn.BatchNorm1d(d))
        self.tok_reg = nn.Parameter(torch.randn(1,1,d)*0.02)
        self.pe  = nn.Embedding(seq+1, d)
        nn.init.trunc_normal_(self.pe.weight, std=0.02)
        self.ped = nn.Dropout(dr)
        dpr = torch.linspace(0, 0.05, nl).tolist()
        self.blocks = nn.ModuleList([TBlock(d,nh,ff,dr,dpr[i]) for i in range(nl)])
        self.norm = nn.LayerNorm(d)
        self.skip_proj = nn.Sequential(
            nn.Linear(in_dim,d*2), nn.LayerNorm(d*2), nn.GELU(), nn.Dropout(dr),
            nn.Linear(d*2,d), nn.LayerNorm(d), nn.GELU())
        self.reg_head = nn.Sequential(
            nn.Linear(d*2,d*2), nn.GELU(), nn.Dropout(dr),
            nn.Linear(d*2,d), nn.GELU(), nn.Linear(d,1))
    def forward(self, x_seq, x_last):
        B, S, _ = x_seq.shape
        h = self.proj(x_seq)
        h = h + self.cnn(h.permute(0,2,1)).permute(0,2,1)
        h = torch.cat([self.tok_reg.expand(B,-1,-1), h], dim=1)
        h = self.ped(h + self.pe(torch.arange(S+1, device=h.device).unsqueeze(0)))
        for blk in self.blocks: h = blk(h)
        h = self.norm(h)
        return self.reg_head(torch.cat([h[:,0], self.skip_proj(x_last)], dim=-1))

def load_model(checkpoint_path='smartgrid_forecast_final.pt', device=None):
    if device is None:
        device = 'cuda' if torch.cuda.is_available() else 'cpu'
    device = torch.device(device)
    ckpt = torch.load(checkpoint_path, map_location=device, weights_only=False)
    cfg  = ckpt['model_config']
    model = ForecastTransformer(**cfg).to(device)
    model.load_state_dict(ckpt['model_state_dict'])
    model.eval()
    sx = RobustScaler()
    sx.center_ = ckpt['scaler_x_params']['center_']
    sx.scale_  = ckpt['scaler_x_params']['scale_']
    sy = StandardScaler()
    sy.mean_  = ckpt['scaler_y_params']['mean_']
    sy.scale_ = ckpt['scaler_y_params']['scale_']
    return model, sx, sy, cfg, ckpt['feature_cols'], device

def prepare_features(df_raw, feature_cols, sx):
    df = df_raw.copy()
    for col in df.columns:
        if any(k in col.lower() for k in ['time','date','stamp']):
            try: df[col] = pd.to_datetime(df[col])
            except: pass
    lc = {c.lower(): c for c in df.columns}
    def find(*kws):
        for kw in kws:
            for k,v in lc.items():
                if kw in k: return v
        return None
    rn = {}
    for canon, kws in [
        ('Voltage_V',          ['voltage']),
        ('Current_A',          ['current']),
        ('Power_kW',           ['power consump','power (kw)','active power','power_kw']),
        ('Reactive_Power_kVAR',['reactive']),
        ('Power_Factor',       ['power factor','pf']),
        ('Solar_Power_kW',     ['solar']),
        ('Wind_Power_kW',      ['wind']),
        ('Grid_Supply_kW',     ['grid supply','grid_supply']),
        ('Temperature_C',      ['temper']),
        ('Humidity_pct',       ['humid']),
        ('Electricity_Price',  ['price','tariff']),
        ('Predicted_Load_kW',  ['predicted load','predicted_load']),
        ('Timestamp',          ['timestamp','time','date']),
    ]:
        orig = find(*kws)
        if orig and orig not in rn.values(): rn[orig] = canon
    df.rename(columns=rn, inplace=True)
    ts_cols = [c for c in df.columns if df[c].dtype == 'datetime64[ns]']
    if ts_cols:
        ts = df[ts_cols[0]]
        df['h_sin']   = np.sin(2*np.pi*ts.dt.hour/24)
        df['h_cos']   = np.cos(2*np.pi*ts.dt.hour/24)
        df['d_sin']   = np.sin(2*np.pi*ts.dt.dayofweek/7)
        df['d_cos']   = np.cos(2*np.pi*ts.dt.dayofweek/7)
        df['m_sin']   = np.sin(2*np.pi*ts.dt.month/12)
        df['m_cos']   = np.cos(2*np.pi*ts.dt.month/12)
        df['weekend'] = (ts.dt.dayofweek>=5).astype(float)
        df['peak']    = ((ts.dt.hour>=8)&(ts.dt.hour<=20)).astype(float)
    if 'Power_kW' in df.columns and 'Power_Factor' in df.columns:
        df['Apparent_kVA'] = df['Power_kW'] / df['Power_Factor'].clip(1e-3)
        df['PF_Dev']       = (1.0 - df['Power_Factor']).abs()
    if all(c in df.columns for c in ['Solar_Power_kW','Wind_Power_kW']):
        df['Renew_kW'] = df['Solar_Power_kW'] + df['Wind_Power_kW']
    if 'Voltage_V' in df.columns:
        df['V_Dev'] = (df['Voltage_V'] - df['Voltage_V'].median()).abs()
    if all(c in df.columns for c in ['Power_kW','Grid_Supply_kW']):
        df['Imbalance'] = (df['Power_kW'] - df['Grid_Supply_kW']).abs()
    for col in [c for c in ['Power_kW','Voltage_V','Current_A'] if c in df.columns]:
        df[f'{col}_r4m']  = df[col].rolling(4,  min_periods=1).mean()
        df[f'{col}_r16m'] = df[col].rolling(16, min_periods=1).mean()
        df[f'{col}_r4s']  = df[col].rolling(4,  min_periods=1).std().fillna(0)
    if 'Power_kW' in df.columns:
        for lag in [1,4,8,96]:
            df[f'Pw_l{lag}'] = df['Power_kW'].shift(lag).bfill()
        df['Pw_d1'] = df['Power_kW'].diff(1).fillna(0)
    if 'Voltage_V' in df.columns:
        df['Vt_d1'] = df['Voltage_V'].diff(1).fillna(0)
    if 'Temperature_C' in df.columns and 'Power_kW' in df.columns:
        df['T_x_P'] = df['Temperature_C'] * df['Power_kW'] / 1e3
    df.fillna(0, inplace=True)
    for c in [c for c in feature_cols if c not in df.columns]:
        df[c] = 0.0
    return sx.transform(df[feature_cols].values.astype(np.float32)), df

def run_inference(model, X_scaled, sy, cfg, device, BS=256):
    SEQ = cfg['seq']
    model.eval()
    preds = []
    with torch.no_grad():
        for start in range(0, len(X_scaled)-SEQ, BS):
            end = min(start+BS, len(X_scaled)-SEQ)
            xw = torch.tensor(
                np.stack([X_scaled[i:i+SEQ] for i in range(start, end)]),
                dtype=torch.float32).to(device)
            xl = torch.tensor(
                X_scaled[start+SEQ-1:end+SEQ-1],
                dtype=torch.float32).to(device)
            p = model(xw, xl).cpu().numpy()
            preds.extend(sy.inverse_transform(p).ravel().tolist())
    return np.array(preds), SEQ - 1

def compute_kpis(pred_kw, true_kw=None, timestamps=None, start_idx=31, window_24h=48, alert_threshold_pct=5.0, ramp_threshold_kw=0.5, peak_capacity_kw=12.0):
    N = len(pred_kw)
    true_aligned = None
    ts_aligned   = None
    if true_kw is not None:
        true_aligned = np.array(true_kw)[start_idx : start_idx + N]
        n_c = min(N, len(true_aligned))
        pred_kw      = pred_kw[:n_c]
        true_aligned = true_aligned[:n_c]
        N = len(pred_kw)
    if timestamps is not None:
        ts_s = pd.Series(pd.to_datetime(timestamps).values)
        ts_aligned = ts_s.iloc[start_idx : start_idx + N].reset_index(drop=True)

    ramp           = np.diff(pred_kw, prepend=pred_kw[0])
    volatility_24h = pd.Series(pred_kw).rolling(window_24h, min_periods=1).std().fillna(0).values
    peak_rolling   = pd.Series(pred_kw).rolling(window_24h, min_periods=1).max().values
    min_rolling    = pd.Series(pred_kw).rolling(window_24h, min_periods=1).min().values
    mean_rolling   = pd.Series(pred_kw).rolling(window_24h, min_periods=1).mean().values
    utilization    = pred_kw / peak_capacity_kw * 100
    alert_ramp     = np.abs(ramp) > ramp_threshold_kw
    alert_peak     = pred_kw > peak_capacity_kw * 0.90

    kpis = {
        'pred_kw'          : pred_kw,
        'true_kw_aligned'  : true_aligned,
        'timestamps'       : ts_aligned,
        'ramp'             : ramp,
        'volatility_24h'   : volatility_24h,
        'peak_rolling_24h' : peak_rolling,
        'min_rolling_24h'  : min_rolling,
        'mean_rolling_24h' : mean_rolling,
        'utilization_pct'  : utilization,
        'alert_ramp'       : alert_ramp,
        'alert_peak'       : alert_peak,
        'n_alerts_ramp'    : int(alert_ramp.sum()),
        'n_alerts_peak'    : int(alert_peak.sum()),
        'pred_mean_kw'     : float(pred_kw.mean()),
        'pred_std_kw'      : float(pred_kw.std()),
        'pred_min_kw'      : float(pred_kw.min()),
        'pred_max_kw'      : float(pred_kw.max()),
        'pred_p25_kw'      : float(np.percentile(pred_kw, 25)),
        'pred_p75_kw'      : float(np.percentile(pred_kw, 75)),
        'pred_p95_kw'      : float(np.percentile(pred_kw, 95)),
    }

    # ── B : Performance Modele ────────────────────────────────────────────────
    if true_aligned is not None:
        p, t = pred_kw, true_aligned
        resid     = p - t
        error_abs = np.abs(resid)
        mask_nz   = t > 0.1
        error_pct = np.where(mask_nz, error_abs / t * 100, 0.0)
        roll_mean = pd.Series(resid).rolling(window_24h, min_periods=1).mean().fillna(0).values
        roll_std  = pd.Series(resid).rolling(window_24h, min_periods=1).std().fillna(0).values
        anomaly   = np.abs(resid - roll_mean) > 2 * roll_std
        kpis.update({
            'mae_kw'           : float(mean_absolute_error(t, p)),
            'rmse_kw'          : float(mean_squared_error(t, p)**0.5),
            'r2'               : float(r2_score(t, p)),
            'mape_pct'         : float(np.mean(error_pct[mask_nz])),
            'residuals'        : resid,
            'error_abs'        : error_abs,
            'error_pct'        : error_pct,
            'mae_rolling_24h'  : pd.Series(error_abs).rolling(window_24h, min_periods=1).mean().values,
            'mape_rolling_24h' : pd.Series(error_pct).rolling(window_24h, min_periods=1).mean().values,
            'drift_cumul'      : np.cumsum(resid),
            'anomaly_mask'     : anomaly,
            'n_anomalies'      : int(anomaly.sum()),
            'anomaly_rate_pct' : float(anomaly.mean() * 100),
            'alert_error'      : error_pct > alert_threshold_pct,
            'n_alerts_error'   : int((error_pct > alert_threshold_pct).sum()),
        })

    # ── C : KPIs Temporels ────────────────────────────────────────────────────
    if ts_aligned is not None and len(ts_aligned) == N:
        ts = pd.DatetimeIndex(ts_aligned)
        df_ts = pd.DataFrame({
            'pred_kw' : pred_kw,
            'hour'    : ts.hour,
            'dow'     : ts.dayofweek,
            'month'   : ts.month,
            'date'    : ts.date,
            'is_peak' : ((ts.hour >= 8) & (ts.hour <= 20)).astype(int),
        })
        if true_aligned is not None:
            df_ts['true_kw']   = true_aligned
            df_ts['error_abs'] = np.abs(pred_kw - true_aligned)

        # Profils
        hourly_profile  = df_ts.groupby('hour')['pred_kw'].agg(['mean','std','max']).rename(
            columns={'mean':'mean_kw','std':'std_kw','max':'max_kw'})
        dow_profile     = df_ts.groupby('dow')['pred_kw'].agg(['mean','std','max']).rename(
            columns={'mean':'mean_kw','std':'std_kw','max':'max_kw'})
        dow_profile.index = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][:len(dow_profile)]
        monthly_profile = df_ts.groupby('month')['pred_kw'].agg(['mean','max']).rename(
            columns={'mean':'mean_kw','max':'max_kw'})

        # Heures de pic (top 5%) et creuses (bottom 5%)
        peak_thr    = np.percentile(pred_kw, 95)
        low_thr     = np.percentile(pred_kw, 5)
        peak_mask   = pred_kw >= peak_thr
        low_mask    = pred_kw <= low_thr
        peak_h_dist = pd.Series(ts.hour[peak_mask]).value_counts().sort_index()
        low_h_dist  = pd.Series(ts.hour[low_mask]).value_counts().sort_index()

        # Heure du peak par jour
        daily_peak_hour = df_ts.groupby('date').apply(
            lambda x: x.loc[x['pred_kw'].idxmax(), 'hour'])
        most_common_peak_hour = int(daily_peak_hour.mode().iloc[0]) \
                                if len(daily_peak_hour) > 0 else None

        # Energie (kWh, step 30min = x0.5)
        energy_total = float(pred_kw.sum() * 0.5)
        energy_daily = float(df_ts.groupby('date')['pred_kw'].sum().mean() * 0.5)

        # Jours a risque surcharge
        n_days_overload = int((df_ts.groupby('date')['pred_kw'].max() > peak_capacity_kw * 0.90).sum())

        # Erreur par heure
        hourly_error = None
        if true_aligned is not None:
            hourly_error = df_ts.groupby('hour')['error_abs'].agg(['mean','max']).rename(
                columns={'mean':'mae_kw','max':'max_err_kw'})

        kpis.update({
            'hourly_profile'         : hourly_profile,
            'dow_profile'            : dow_profile,
            'monthly_profile'        : monthly_profile,
            'peak_hour_distribution' : peak_h_dist,
            'low_hour_distribution'  : low_h_dist,
            'most_common_peak_hour'  : most_common_peak_hour,
            'peak_threshold_kw'      : float(peak_thr),
            'low_threshold_kw'       : float(low_thr),
            'peak_mean_kw'           : float(pred_kw[peak_mask].mean()),
            'low_mean_kw'            : float(pred_kw[low_mask].mean()),
            'peak_to_low_ratio'      : float(pred_kw[peak_mask].mean() / max(pred_kw[low_mask].mean(), 1e-6)),
            'energy_total_kwh'       : energy_total,
            'energy_daily_avg_kwh'   : energy_daily,
            'n_days_overload_risk'   : n_days_overload,
            'daily_peak_hour_series' : daily_peak_hour,
            'hourly_error_profile'   : hourly_error,
        })
    return kpis

def multistep_forecast(model, X_scaled, sy, cfg, feature_cols, device, horizon=8, BS=256):
    SEQ = cfg['seq']
    pw_idx = feature_cols.index('Power_kW') if 'Power_kW' in feature_cols else None
    pw_l1  = feature_cols.index('Pw_l1') if 'Pw_l1' in feature_cols else None
    X_buf  = X_scaled.copy()
    all_f  = []
    model.eval()
    for h in range(1, horizon+1):
        preds_h = []
        with torch.no_grad():
            for start in range(0, len(X_buf)-SEQ, BS):
                end = min(start+BS, len(X_buf)-SEQ)
                xw = torch.tensor(np.stack([X_buf[i:i+SEQ] for i in range(start, end)]), dtype=torch.float32).to(device)
                xl = torch.tensor(X_buf[start+SEQ-1:end+SEQ-1], dtype=torch.float32).to(device)
                p = model(xw, xl).cpu().numpy()
                preds_h.extend(sy.inverse_transform(p).ravel().tolist())
        preds_h = np.array(preds_h)
        all_f.append(preds_h)
        ps = sy.transform(preds_h.reshape(-1,1)).ravel()
        X_buf = np.roll(X_buf, -1, axis=0)
        vn = len(ps)
        if pw_idx is not None: X_buf[SEQ-1:SEQ-1+vn, pw_idx] = ps
        if pw_l1  is not None: X_buf[SEQ:SEQ+vn, pw_l1]  = ps
    return np.array(all_f)


# ══════════════════════════════════════════════════════════════════════════════
# 7. AFFICHAGE RESUME
# ══════════════════════════════════════════════════════════════════════════════

def print_kpi_summary(kpis, forecasts=None, true_kw_full=None):
    sep = "=" * 62
    print(f"\n{sep}")
    print("  KPI DASHBOARD - RESUME COMPLET")
    print(sep)

    print("\n[TEMPS REEL - dernier timestep]")
    print(f"  Load predit         : {kpis['pred_kw'][-1]:.2f} kW")
    print(f"  Rampe               : {kpis['ramp'][-1]:+.3f} kW/step")
    print(f"  Utilisation reseau  : {kpis['utilization_pct'][-1]:.1f} %")
    print(f"  Peak predit 24h     : {kpis['peak_rolling_24h'][-1]:.2f} kW")
    print(f"  Volatilite 24h      : {kpis['volatility_24h'][-1]:.3f} kW")

    print("\n[STATISTIQUES GLOBALES PREDICTIONS]")
    print(f"  Moyenne             : {kpis['pred_mean_kw']:.2f} kW")
    print(f"  Ecart-type          : {kpis['pred_std_kw']:.2f} kW")
    print(f"  Min / Max           : {kpis['pred_min_kw']:.2f} / {kpis['pred_max_kw']:.2f} kW")
    print(f"  P25 / P75 / P95     : {kpis['pred_p25_kw']:.2f} / "
          f"{kpis['pred_p75_kw']:.2f} / {kpis['pred_p95_kw']:.2f} kW")

    if 'mae_kw' in kpis:
        print("\n[PERFORMANCE MODELE]")
        print(f"  MAE                 : {kpis['mae_kw']:.4f} kW")
        print(f"  RMSE                : {kpis['rmse_kw']:.4f} kW")
        print(f"  R2                  : {kpis['r2']:.4f}")
        print(f"  MAPE                : {kpis['mape_pct']:.2f} %")
        print(f"  Drift cumule final  : {kpis['drift_cumul'][-1]:+.3f} kW")
        print(f"  Anomalies (2sigma)  : {kpis['n_anomalies']} ({kpis['anomaly_rate_pct']:.1f}%)")
        print(f"  Alertes erreur >5%  : {kpis['n_alerts_error']}")

    if 'hourly_profile' in kpis:
        print("\n[PROFIL HORAIRE - charge moyenne par heure]")
        hp = kpis['hourly_profile']
        max_val = hp['mean_kw'].max()
        for h in range(24):
            if h in hp.index:
                bar = '#' * int(hp.loc[h,'mean_kw'] / max_val * 30)
                print(f"  {h:02d}h : {hp.loc[h,'mean_kw']:5.2f} kW  {bar}")

    if 'most_common_peak_hour' in kpis:
        print(f"\n[HEURES DE PIC]")
        print(f"  Seuil pic (P95)          : {kpis['peak_threshold_kw']:.2f} kW")
        print(f"  Heure pic la + frequente : {kpis['most_common_peak_hour']:02d}h")
        print(f"  Charge moy. pic          : {kpis['peak_mean_kw']:.2f} kW")
        print(f"  Charge moy. creux        : {kpis['low_mean_kw']:.2f} kW")
        print(f"  Ratio pic/creux          : {kpis['peak_to_low_ratio']:.2f}x")
        print(f"  Top 5 heures de pic :")
        for h, cnt in kpis['peak_hour_distribution'].nlargest(5).items():
            print(f"    {h:02d}h -> {cnt} occurrences")

    if 'energy_total_kwh' in kpis:
        print(f"\n[ENERGIE ESTIMEE]")
        print(f"  Total periode       : {kpis['energy_total_kwh']:,.1f} kWh")
        print(f"  Moyenne journaliere : {kpis['energy_daily_avg_kwh']:.1f} kWh/jour")

    if 'n_days_overload_risk' in kpis:
        print(f"\n[RISQUE SURCHARGE]")
        print(f"  Jours >90% capacite : {kpis['n_days_overload_risk']}")
        print(f"  Alertes rampe       : {kpis['n_alerts_ramp']}")
        print(f"  Alertes peak        : {kpis['n_alerts_peak']}")

    if 'dow_profile' in kpis:
        print(f"\n[PROFIL JOUR DE LA SEMAINE]")
        for day, row in kpis['dow_profile'].iterrows():
            print(f"  {day} : moy={row['mean_kw']:.2f} kW  max={row['max_kw']:.2f} kW")

    if 'hourly_error_profile' in kpis and kpis['hourly_error_profile'] is not None:
        he = kpis['hourly_error_profile']
        print(f"\n[ERREUR PAR HEURE]")
        print(f"  3 heures + difficiles : "
              f"{[(f'{h:02d}h', f'{v:.3f}kW') for h,v in he['mae_kw'].nlargest(3).items()]}")
        print(f"  3 heures + faciles    : "
              f"{[(f'{h:02d}h', f'{v:.3f}kW') for h,v in he['mae_kw'].nsmallest(3).items()]}")

    if forecasts is not None:
        print(f"\n[FORECAST AUTOREGRESSIF]")
        for h in range(len(forecasts)):
            mae_str = ""
            if true_kw_full is not None:
                nc = min(len(forecasts[h]), len(true_kw_full))
                mae_str = f"  MAE={mean_absolute_error(true_kw_full[:nc], forecasts[h][:nc]):.3f} kW"
            print(f"  h+{h+1} ({(h+1)*30:3d}min) : "
                  f"moy={forecasts[h].mean():.2f} kW  "
                  f"max={forecasts[h].max():.2f} kW{mae_str}")

    print(f"\n{sep}\n")


# ══════════════════════════════════════════════════════════════════════════════
# 8. POINT D'ENTREE
# ══════════════════════════════════════════════════════════════════════════════

if __name__ == '__main__':

    # 1. Charger le modele
    model, sx, sy, cfg, feature_cols, device = load_model('../models/smartgrid_forecast_final.pt')

    # 2. Charger les donnees brutes
    df_raw = pd.read_csv('../data/smart_grid_dataset.csv')

    # 3. Split IDENTIQUE a l'entrainement — TEST SET uniquement (derniers 15%)
    n     = len(df_raw)
    n_tr  = int(n * 0.70)
    n_va  = int(n * 0.15)
    df_te = df_raw.iloc[n_tr + n_va :].reset_index(drop=True)
    print(f"Test set : {len(df_te):,} lignes")

    # 4. Feature engineering
    X_scaled, df_eng = prepare_features(df_te, feature_cols, sx)

    # 5. Ground truth et timestamps depuis le test set (series completes)
    true_kw_full = None
    for col in ['Predicted Load (kW)', 'Predicted_Load_kW',
                'Power Consumption (kW)', 'Power_kW']:
        if col in df_te.columns:
            true_kw_full = df_te[col].fillna(0).values
            print(f"Ground truth : '{col}'")
            break

    timestamps_full = None
    for col in df_te.columns:
        if any(k in col.lower() for k in ['time','date','stamp']):
            timestamps_full = df_te[col]
            print(f"Timestamps   : '{col}'")
            break

    # 6. Inference — pred[k] correspond a timestep k+31 dans df_te
    pred_kw, start_idx = run_inference(model, X_scaled, sy, cfg, device)
    print(f"Inference : {len(pred_kw):,} predictions  (start_idx={start_idx})")

    # 7. Calcul KPIs
    kpis = compute_kpis(
        pred_kw             = pred_kw,
        true_kw             = true_kw_full,    # serie complete, alignement auto
        timestamps          = timestamps_full,  # serie complete, alignement auto
        start_idx           = start_idx,        # = SEQ-1 = 31
        window_24h          = 48,
        alert_threshold_pct = 5.0,
        ramp_threshold_kw   = 0.5,
        peak_capacity_kw    = 12.0,
    )

    # 8. Forecast autoregressif 4h
    forecasts = multistep_forecast(
        model, X_scaled, sy, cfg, feature_cols, device, horizon=8)

    # 9. Affichage
    true_for_fc = kpis.get('true_kw_aligned')
    print_kpi_summary(kpis, forecasts, true_for_fc)