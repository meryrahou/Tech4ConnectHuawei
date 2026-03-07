import os
import torch
import torch.nn as nn
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from datetime import datetime

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../../../models/smartgrid_ae.pt")
DATA_PATH  = os.path.join(os.path.dirname(__file__), "../../../data/smart_grid_dataset.csv")

class ConvAutoencoder(nn.Module):
    def __init__(self, n_signals=4, seq=32, latent_dim=8, dr=0.1):
        super().__init__()
        self.n_signals  = n_signals
        self.seq        = seq
        self.latent_dim = latent_dim

        self.encoder = nn.Sequential(
            nn.Conv1d(n_signals,  16,         3, stride=2, padding=1),
            nn.BatchNorm1d(16),  nn.GELU(),  nn.Dropout(dr),
            nn.Conv1d(16,         32,         3, stride=2, padding=1),
            nn.BatchNorm1d(32),  nn.GELU(),  nn.Dropout(dr),
            nn.Conv1d(32,         latent_dim, 3, stride=2, padding=1),
            nn.BatchNorm1d(latent_dim), nn.GELU(),
        )
        self.decoder = nn.Sequential(
            nn.ConvTranspose1d(latent_dim, 32,        4, stride=2, padding=1),
            nn.BatchNorm1d(32), nn.GELU(),  nn.Dropout(dr),
            nn.ConvTranspose1d(32,         16,        4, stride=2, padding=1),
            nn.BatchNorm1d(16), nn.GELU(),  nn.Dropout(dr),
            nn.ConvTranspose1d(16,         n_signals, 4, stride=2, padding=1),
        )

    def forward(self, x):
        x_t = x.permute(0, 2, 1)
        z   = self.encoder(x_t)
        out = self.decoder(z)[:, :, :self.seq]
        return out.permute(0, 2, 1)

    @torch.no_grad()
    def reconstruction_error(self, x):
        rec  = self.forward(x)
        diff = (x - rec) ** 2
        return diff.mean(dim=(1, 2)), diff.mean(dim=1)

_model = None
_scaler = None
_ckpt = None
_df_test = None

def load_ae_model(device='cpu'):
    global _model, _scaler, _ckpt
    if _model is not None:
        return _model, _scaler, _ckpt
        
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(f"Autoencoder model not found at {MODEL_PATH}")

    ckpt = torch.load(MODEL_PATH, map_location=device, weights_only=False)
    cfg  = ckpt['model_config']

    model = ConvAutoencoder(
        n_signals  = cfg['n_signals'],
        seq        = cfg['seq'],
        latent_dim = cfg['latent_dim'],
    ).to(device)
    model.load_state_dict(ckpt['model_state'])
    model.eval()

    scaler         = StandardScaler()
    scaler.mean_   = ckpt['scaler_mean']
    scaler.scale_  = ckpt['scaler_scale']
    scaler.n_features_in_ = len(ckpt['scaler_mean'])

    _model = model
    _scaler = scaler
    _ckpt = ckpt
    return model, scaler, ckpt

def get_test_data():
    global _df_test
    if _df_test is not None:
        return _df_test
        
    df_raw = pd.read_csv(DATA_PATH)
    
    # Col mapping
    _lc = {c.lower(): c for c in df_raw.columns}
    def _find(*kws):
        for kw in kws:
            for k, v in _lc.items():
                if kw in k:
                    return v
        return None

    _col_map = {
        'Voltage_V'    : _find('voltage', 'volt', 'tension'),
        'Current_A'    : _find('current', 'ampere', 'courant', 'amps'),
        'Power_kW'     : _find('power consumption', 'power_kw', 'puissance', 'load'),
        'Power_Factor' : _find('power factor', 'power_factor', 'facteur'),
    }
    _rename = {v: k for k, v in _col_map.items() if v and v != k}
    if _rename:
        df_raw = df_raw.rename(columns=_rename)
        
    n = len(df_raw)
    _df_test = df_raw.iloc[int(n * 0.85):].copy().reset_index(drop=True)
    return _df_test

def get_network_quality(custom_data=None):
    """ Runs inference on a sliding window of the dataset based on current time.
        If custom_data is provided, it replaces the final timestep to evaluate
        specific machine telemetry passing through the network layer.
    """
    model, scaler, ckpt = load_ae_model()
    df = get_test_data()
    
    signals      = ckpt['signals']
    seq          = ckpt['model_config']['seq']
    threshold    = float(ckpt['threshold'])
    v_nominal    = float(ckpt.get('v_nominal',   230.0))
    pf_low       = float(ckpt.get('pf_low',      0.85))
    pf_critical  = float(ckpt.get('pf_critical', 0.80))
    i_overload   = float(ckpt.get('i_overload',  0.90))
    
    # Determine slice based on current time (minute helps give it some variation)
    now = datetime.now()
    mins = now.hour * 60 + now.minute
    step_idx = (mins * 2) % (len(df) - seq) # 2 steps per minute to move faster through data
    
    # Grab the sequence window baseline structure
    df_slice = df.iloc[step_idx : step_idx + seq].copy()
    
    # Inject Custom Data into the last timestep of the sequence
    if custom_data is not None:
        for key in custom_data:
            if key in df_slice.columns:
                df_slice.iloc[-1, df_slice.columns.get_loc(key)] = custom_data[key]
                
    X_raw = df_slice[signals].ffill().fillna(0).values.astype(np.float32)
    X_sc  = scaler.transform(X_raw)
    X_win = np.expand_dims(X_sc, axis=0)
    
    X_t = torch.tensor(X_win, dtype=torch.float32)
    with torch.no_grad():
        et, es = model.reconstruction_error(X_t)
        
    error = et.item()
    error_sig = es[0].numpy()
    
    is_anomaly = error > threshold
    score_norm = min(1.0, error / (threshold * 3))
    
    # Classify anomaly if present
    types = []
    i_max_ref = float(np.percentile(df['Current_A'].values, 99)) if 'Current_A' in df.columns else 50.0
    
    last_row = df_slice.iloc[-1]
    
    flags = []
    if 'Voltage_V' in df_slice.columns:
        v_dev = (last_row['Voltage_V'] - v_nominal) / v_nominal
        if v_dev > 0.08: flags.append('SURTENSION')
        elif v_dev < -0.08: flags.append('SOUS-TENSION')
        elif abs(v_dev) > 0.05: flags.append('FLUCTUATION V')
        
    if 'Current_A' in df_slice.columns and last_row['Current_A'] > i_max_ref * i_overload:
        flags.append('SURCOURANT')
        
    if 'Power_Factor' in df_slice.columns:
        if last_row['Power_Factor'] < pf_critical: flags.append('PF CRITIQUE')
        elif last_row['Power_Factor'] < pf_low: flags.append('PF BAS')
        
    anomaly_type = ' + '.join(flags) if flags else ('MULTI-SIGNAL' if is_anomaly else '—')
    
    if score_norm > 0.67:
        status = 'Alert'
    elif score_norm > 0.33:
        status = 'Warning'
    else:
        status = 'Normal'
        
    # Also calculate 24h stats mock based on historical slice
    w24 = 48
    history_slice = df.iloc[max(0, step_idx - w24) : step_idx + seq]
    
    return {
        "score": score_norm,
        "raw_error": error,
        "threshold": threshold,
        "is_anomaly": is_anomaly,
        "status": status,
        "type": anomaly_type if is_anomaly else "Normal",
        "signals": {
            "Voltage_V": float(last_row.get('Voltage_V', 0)),
            "Current_A": float(last_row.get('Current_A', 0)),
            "Power_kW": float(last_row.get('Power_kW', 0)),
            "Power_Factor": float(last_row.get('Power_Factor', 0))
        },
        "signal_contributions": {
            sig: float(val) for sig, val in zip(signals, error_sig)
        },
        "i_max_ref": i_max_ref,
        "v_nominal": v_nominal,
        "pf_critical": pf_critical,
        "pf_low": pf_low
    }
