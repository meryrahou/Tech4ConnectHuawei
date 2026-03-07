import numpy as np
import pandas as pd
import joblib
import pickle
import os
from datetime import datetime

# Path to the serialized models (relative to the backend root)
MODEL_DIR = os.path.join(os.path.dirname(__file__), "../../../models")
COX_PATH = os.path.join(MODEL_DIR, "cox_model.pkl")
STACK_PATH = os.path.join(MODEL_DIR, "stacking_model.joblib")
SCALER_PATH = os.path.join(MODEL_DIR, "scaler.joblib")

# Global variables for the models
_cph = None
_stacker = None
_scaler = None

def load_models():
    """Lazy-load the trained models from Model 04."""
    global _cph, _stacker, _scaler
    if _cph is None and os.path.exists(COX_PATH):
        with open(COX_PATH, 'rb') as f:
            _cph = pickle.load(f)
    if _stacker is None and os.path.exists(STACK_PATH):
        _stacker = joblib.load(STACK_PATH)
    if _scaler is None and os.path.exists(SCALER_PATH):
        _scaler = joblib.load(SCALER_PATH)

def predict_maintenance_status(sensor_data):
    """
    Main entry point for predictive maintenance.
    Input: dict with Air_temperature, Process_temperature, Rotational_speed, Torque, Tool_wear, Type_mapped
    Returns: {
        'rul_minutes': int,
        'survival_probability': float,
        'failure_mode': str
    }
    """
    load_models()
    
    # Prepare data for prediction
    df = pd.DataFrame([sensor_data])

    # 1. Failure Mode Classification (Raw)
    LABEL_MAP = {0: 'TWF', 1: 'HDF', 2: 'PWF', 3: 'OSF'}
    raw_failure_mode = "Normal"
    if _stacker and _scaler:
        feat_cols = ['Air_temperature', 'Process_temperature', 'Rotational_speed', 'Torque', 'Tool_wear', 'Type_mapped']
        X_scaled = _scaler.transform(df[feat_cols])
        pred_label = int(_stacker.predict(X_scaled)[0])
        raw_failure_mode = LABEL_MAP.get(pred_label, "Unknown")

    # 2. Survival & Dynamic RUL Calculation
    current_wear = sensor_data['Tool_wear']
    cox_input = df.copy()
    cox_input.rename(columns={'Tool_wear': 'TTF'}, inplace=True)
    cox_input['Event'] = 0
    
    surv_prob_50min = 1.0
    dynamic_rul = 0
    
    if _cph:
        surv_func = _cph.predict_survival_function(cox_input)
        series = surv_func.iloc[:, 0]
        
        # A. Survival at precisely +50 minutes
        future_t = current_wear + 50
        times = series.index
        closest_t = times[times <= future_t].max() if any(times <= future_t) else times.min()
        surv_prob_50min = float(series.loc[closest_t])
        
        # B. Dynamic RUL (Time until survival drops to 50%)
        threshold = 0.5
        times_below = series[series <= threshold].index
        if len(times_below) > 0:
            t_fail = times_below.min()
            dynamic_rul = max(0, t_fail - current_wear)
        else:
            # If it never drops to 50%, use max index as pessimistic RUL
            t_fail = series.index.max()
            dynamic_rul = max(0, t_fail - current_wear)

    # 3. Status Classification
    # Healthy: >= 70% | Warning: 30% - 70% | Failing: < 30%
    display_prob = round(surv_prob_50min * 100, 1)
    
    if display_prob >= 70:
        status = "Healthy"
    elif display_prob >= 30:
        status = "Warning"
    else:
        # For critical state, return the specific AI-detected failure mode
        status = raw_failure_mode if raw_failure_mode != "Normal" else "Failing"

    # Reference life for capacity percentage (standardized to 250 min tool wear)
    tool_wear_limit = 250
    life_capacity = round((dynamic_rul / tool_wear_limit) * 100, 1)

    return {
        "rul_minutes_remaining": int(dynamic_rul),
        "survival_probability_50min": display_prob,
        "predicted_failure_mode": status,
        "life_capacity_percent": min(100.0, life_capacity),
        "telemetry": {
            "tool_wear": current_wear,
            "tool_wear_max": tool_wear_limit,
            "air_temp": sensor_data.get('Air_temperature'),
            "process_temp": sensor_data.get('Process_temperature'),
            "torque": sensor_data.get('Torque'),
            "rpm": sensor_data.get('Rotational_speed')
        }
    }

# --- Original Helper Functions (Retained for Compatibility) ---

def forecast_consumption(history_24h):
    if not history_24h: return 450.0
    avg = sum(history_24h) / len(history_24h)
    return round(avg * (1 + np.random.uniform(-0.05, 0.05)), 2)

def detect_anomalies(readings):
    """
    Statistical anomaly detection based on Z-score.
    """
    if len(readings) < 10:
        return []
        
    df = pd.DataFrame(readings)
    mean, std = df['voltage'].mean(), df['voltage'].std()
    anomalies = []
    for idx, row in df.iterrows():
        z = (row['voltage'] - mean) / std if std > 0 else 0
        if abs(z) > 3:
            anomalies.append({
                "index": idx, "timestamp": row['timestamp'],
                "type": "Voltage Fluctuation",
                "severity": "Critical" if abs(z) > 4 else "Medium"
            })
    return anomalies
