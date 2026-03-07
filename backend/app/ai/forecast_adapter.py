import os
import pandas as pd
import numpy as np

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

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../../../models/smartgrid_forecast_final.pt")
DATA_PATH = os.path.join(os.path.dirname(__file__), "../../../data/smart_grid_dataset.csv")

def load_forecast_model():
    global _model, _sx, _sy, _cfg, _feature_cols, _device
    if _model is None and os.path.exists(MODEL_PATH):
        try:
            device = 'cpu'
            _model, _sx, _sy, _cfg, _feature_cols, _device = load_model(MODEL_PATH, device=device)
        except Exception as e:
            print("Failed to load forecast model:", e)
            _model = None

def get_forecast_kpis():
    global _df_te
    load_forecast_model()
    if not _model:
        return {"error": "Forecast model could not be loaded"}

    if _df_te is None:
        print("Caching massive CSV dataset to RAM...")
        df_raw = pd.read_csv(DATA_PATH)
        n = len(df_raw)
        n_tr = int(n * 0.70)
        n_va = int(n * 0.15)
        _df_te = df_raw.iloc[n_tr + n_va:].reset_index(drop=True)
        # Keep only the last 400 rows for lightning-fast real-time dashboard inference
        _df_te = _df_te.iloc[-400:].reset_index(drop=True)
    
    df_te = _df_te

    X_scaled, df_eng = prepare_features(df_te, _feature_cols, _sx)

    true_kw_full = df_te['Power Consumption (kW)'].fillna(0).values if 'Power Consumption (kW)' in df_te.columns else None
    timestamps_full = df_te['Timestamp'] if 'Timestamp' in df_te.columns else None

    # Inference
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

    X_scaled_last_window = X_scaled[-(_cfg['seq'] + 1):]
    forecasts = multistep_forecast(_model, X_scaled_last_window, _sy, _cfg, _feature_cols, _device, horizon=8)

    # 1. Chart Data
    chart_data = []
    base_time = pd.Timestamp("2025-11-20 09:45:00")
    
    if true_kw_full is not None:
        last_5_true = true_kw_full[start_idx + len(pred_kw) - 6 : start_idx + len(pred_kw) - 1]
        for i, val in enumerate(last_5_true):
            t = base_time + pd.Timedelta(minutes=15 * (i+1))
            chart_data.append({
                "time": t.strftime("%H:%M"),
                "consumption": round(float(val), 2),
                "injected": round(float(val * 0.4), 2),
                "grid": round(float(val * 0.6), 2),
                "forecast": None
            })

    t_now = base_time + pd.Timedelta(minutes=15 * 6)
    curr_pred = float(pred_kw[-1])
    chart_data.append({
        "time": t_now.strftime("%H:%M"),
        "consumption": round(curr_pred, 2),
        "injected": round(curr_pred * 0.4, 2),
        "grid": round(curr_pred * 0.6, 2),
        "forecast": round(curr_pred, 2)
    })

    for i in range(len(forecasts)):
        t_f = t_now + pd.Timedelta(minutes=30 * (i+1))
        val_f = float(forecasts[i][-1])
        chart_data.append({
            "time": t_f.strftime("%H:%M"),
            "consumption": None,
            "injected": round(val_f * 0.4, 2),
            "grid": None,
            "forecast": round(val_f, 2)
        })

    # 2. Alerts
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

    # 3. Performance
    performance = {}
    if 'r2' in kpis:
        performance = {
            "r2": round(kpis['r2'] * 100, 2),
            "mape": round(kpis['mape_pct'], 2),
            "mae": round(kpis['mae_kw'], 3),
            "anomaly_rate": round(kpis['anomaly_rate_pct'], 1),
            "drift_kw": round(kpis['drift_cumul'][-1], 2)
        }

    # 4. Hourly Profile
    profile_dict = {}
    if 'hourly_profile' in kpis:
        hp = kpis['hourly_profile']
        for h in range(24):
            if h in hp.index:
                mean_kw = float(hp.loc[h, 'mean_kw'])
                is_peak = bool(mean_kw >= kpis.get('peak_threshold_kw', 10.0))
                profile_dict[f"{h:02d}h"] = {
                    "load": round(mean_kw, 2),
                    "isPeak": is_peak,
                    "costFactor": round(1.5 if is_peak else 0.8, 2)
                }

    stats = {
        "current_load": round(curr_pred, 2),
        "peak_24h": round(float(kpis['peak_rolling_24h'][-1]), 2),
        "volatility_24h": round(float(kpis['volatility_24h'][-1]), 3),
        "utilization_pct": round(utilization, 1),
        "total_energy_kwh": round(kpis.get('energy_total_kwh', 0), 1),
        "daily_avg_kwh": round(kpis.get('energy_daily_avg_kwh', 0), 1),
    }

    return {
        "status": "success",
        "stats": stats,
        "chart_data": chart_data,
        "alerts": alerts,
        "performance": performance,
        "hourly_profile": profile_dict
    }
