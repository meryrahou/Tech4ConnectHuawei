import os
import pandas as pd
import numpy as np
from datetime import datetime

from .forecasting import (
    load_model,
    prepare_features,
    run_inference,
    compute_kpis,
    multistep_forecast
)

# Global cache for the PyTorch model
_model = None
_sx = None
_sy = None
_cfg = None
_feature_cols = None
_device = None
_df_te = None

# 24-hour prediction ring buffer — generated once, indexed by real time
_daily_cache = None       # list of 96 dicts, one per 15-min slot
_cache_date  = None       # date string the cache was built for

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../../../models/smartgrid_forecast_final.pt")
DATA_PATH  = os.path.join(os.path.dirname(__file__), "../../../data/smart_grid_dataset.csv")

def load_forecast_model():
    global _model, _sx, _sy, _cfg, _feature_cols, _device
    if _model is None and os.path.exists(MODEL_PATH):
        try:
            device = 'cpu'
            _model, _sx, _sy, _cfg, _feature_cols, _device = load_model(MODEL_PATH, device=device)
        except Exception as e:
            print("Failed to load forecast model:", e)
            _model = None


def _build_daily_cache():
    """
    Run the Transformer model over the full test set, sample exactly 96 evenly-spaced
    predictions (one per 15-min slot), and tag each with the wall-clock HH:MM for today.
    This is rebuilt every calendar day.
    """
    global _df_te

    if _df_te is None:
        print("Caching massive CSV dataset to RAM...")
        df_raw  = pd.read_csv(DATA_PATH)
        n       = len(df_raw)
        n_tr    = int(n * 0.70)
        n_va    = int(n * 0.15)
        _df_te  = df_raw.iloc[n_tr + n_va:].reset_index(drop=True)
        _df_te  = _df_te.iloc[-400:].reset_index(drop=True)

    df_te         = _df_te
    X_scaled, _   = prepare_features(df_te, _feature_cols, _sx)
    true_kw_full  = df_te['Power Consumption (kW)'].fillna(0).values \
                    if 'Power Consumption (kW)' in df_te.columns else None

    pred_kw, start_idx = run_inference(_model, X_scaled, _sy, _cfg, _device)

    # We have ~N predictions; pick 96 evenly-spaced values for a full day ring
    N      = len(pred_kw)
    N_true = len(true_kw_full) if true_kw_full is not None else N
    indices = np.linspace(0, min(N, N_true) - 1, 96, dtype=int)

    slots = []
    for slot_idx, data_idx in enumerate(indices):
        pred_val  = float(pred_kw[min(data_idx, N - 1)])
        true_val  = float(true_kw_full[start_idx + min(data_idx, N_true - start_idx - 1)]) \
                    if true_kw_full is not None else pred_val
        slots.append({
            "pred":  round(pred_val, 2),
            "true":  round(true_val, 2),
        })

    print(f"[forecast_adapter] Built 24h ring cache: {len(slots)} slots")
    return slots


def _get_slot_index():
    """Return the 15-min slot index (0-95) matching the current wall-clock time."""
    now    = datetime.now()
    mins   = now.hour * 60 + now.minute
    return (mins // 15) % 96


def _ensure_cache():
    global _daily_cache, _cache_date
    today = datetime.now().strftime("%Y-%m-%d")
    if _daily_cache is None or _cache_date != today:
        print(f"[forecast_adapter] (Re)building daily cache for {today}")
        _daily_cache = _build_daily_cache()
        _cache_date  = today


def get_forecast_kpis():
    load_forecast_model()
    if not _model:
        return {"error": "Forecast model could not be loaded"}

    _ensure_cache()
    slots     = _daily_cache
    N         = len(slots)          # always 96
    slot_now  = _get_slot_index()   # current 15-min slot (0-95)

    # ── 1. Chart Data ───────────────────────────────────────────────────────────
    # Build a 14-point window: 5 historical actuals + NOW + 8 future forecasts
    chart_data = []
    base_time  = pd.Timestamp.now().floor('15min')

    # 5 historical actuals (real measured values from ring)
    for back in range(5, 0, -1):
        hist_slot = (slot_now - back) % N
        t         = base_time - pd.Timedelta(minutes=15 * back)
        val       = slots[hist_slot]["true"]
        chart_data.append({
            "time":        t.strftime("%H:%M"),
            "consumption": val,
            "injected":    round(val * 0.4, 2),
            "grid":        round(val * 0.6, 2),
            "forecast":    None
        })

    # NOW — both actual and forecast overlap
    curr_val = slots[slot_now]["true"]
    curr_pred = slots[slot_now]["pred"]
    chart_data.append({
        "time":        base_time.strftime("%H:%M"),
        "consumption": curr_val,
        "injected":    round(curr_val * 0.4, 2),
        "grid":        round(curr_val * 0.6, 2),
        "forecast":    curr_pred
    })

    # 8 future forecast-only slots (using the ring — looping at midnight)
    for fwd in range(1, 9):
        fwd_slot = (slot_now + fwd) % N
        t_f      = base_time + pd.Timedelta(minutes=15 * fwd)
        fwd_pred = slots[fwd_slot]["pred"]
        chart_data.append({
            "time":        t_f.strftime("%H:%M"),
            "consumption": None,
            "injected":    round(fwd_pred * 0.4, 2),
            "grid":        None,
            "forecast":    fwd_pred
        })

    # ── 2. Live KPIs ────────────────────────────────────────────────────────────
    # Run the full compute_kpis once on the entire pred_kw array for proper stats
    global _df_te
    if _df_te is None:
        _ensure_cache()

    df_te         = _df_te
    X_scaled, _   = prepare_features(df_te, _feature_cols, _sx)
    true_kw_full  = df_te['Power Consumption (kW)'].fillna(0).values \
                    if 'Power Consumption (kW)' in df_te.columns else None
    timestamps_full = df_te['Timestamp'] if 'Timestamp' in df_te.columns else None

    pred_kw, start_idx = run_inference(_model, X_scaled, _sy, _cfg, _device)

    kpis = compute_kpis(
        pred_kw=pred_kw,
        true_kw=true_kw_full,
        timestamps=timestamps_full,
        start_idx=start_idx,
        window_24h=48,
        alert_threshold_pct=5.0,
        ramp_threshold_kw=0.5,
        peak_capacity_kw=12.0
    )

    # ── 3. Alerts ───────────────────────────────────────────────────────────────
    alerts = []
    ramp = float(kpis['ramp'][-1])
    if ramp > 0.5:
        alerts.append({
            "type": "ramp", "title": "Load Ramp Spike", "desc": f"+{ramp:.3f} kW/step detected",
            "target": "Real-time Metrics", "color": "text-rose-500", "bg": "bg-rose-50"
        })

    utilization = min(100.0, float(kpis['utilization_pct'][-1]))
    if utilization > 85.0:
        alerts.append({
            "type": "utilization", "title": "Grid Capacity Alert",
            "desc": f"Current utilization at {utilization:.1f}%", "target": "System Load",
            "color": "text-rose-600", "bg": "bg-rose-50"
        })

    alerts.append({
        "type": "peak", "title": "Expected Peak Approaching",
        "desc": f"{kpis['peak_rolling_24h'][-1]:.2f} kW forecast near horizon", "target": "AI Horizon Forecast",
        "color": "text-amber-500", "bg": "bg-amber-50"
    })

    # ── 4. Performance ──────────────────────────────────────────────────────────
    performance = {}
    if 'r2' in kpis:
        performance = {
            "r2":           round(kpis['r2'] * 100, 2),
            "mape":         round(kpis['mape_pct'], 2),
            "mae":          round(kpis['mae_kw'], 3),
            "anomaly_rate": round(kpis['anomaly_rate_pct'], 1),
            "drift_kw":     round(kpis['drift_cumul'][-1], 2)
        }

    # ── 5. Hourly Profile ───────────────────────────────────────────────────────
    profile_dict = {}
    if 'hourly_profile' in kpis:
        hp = kpis['hourly_profile']
        for h in range(24):
            if h in hp.index:
                mean_kw = float(hp.loc[h, 'mean_kw'])
                is_peak = bool(mean_kw >= kpis.get('peak_threshold_kw', 10.0))
                profile_dict[f"{h:02d}h"] = {
                    "load":       round(mean_kw, 2),
                    "isPeak":     is_peak,
                    "costFactor": round(1.5 if is_peak else 0.8, 2)
                }

    # ── 6. Stats ────────────────────────────────────────────────────────────────
    stats = {
        "current_load":      round(curr_pred, 2),
        "peak_24h":          round(float(kpis['peak_rolling_24h'][-1]), 2),
        "volatility_24h":    round(float(kpis['volatility_24h'][-1]), 3),
        "utilization_pct":   round(utilization, 1),
        "total_energy_kwh":  round(kpis.get('energy_total_kwh', 0), 1),
        "daily_avg_kwh":     round(kpis.get('energy_daily_avg_kwh', 0), 1),
        "co2_emission_kt":   round(kpis.get('energy_total_kwh', 0) * 0.0004, 3),
        "anomaly_rate_pct":  round(kpis.get('anomaly_rate_pct', 0), 2),
        "n_alerts_peak_24h": int(kpis.get('n_alerts_peak', 0))
    }

    return {
        "status":        "success",
        "stats":         stats,
        "chart_data":    chart_data,
        "alerts":        alerts,
        "performance":   performance,
        "hourly_profile": profile_dict
    }
