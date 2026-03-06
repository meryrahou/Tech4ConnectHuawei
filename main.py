from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import joblib
import pandas as pd
import numpy as np
import os
from datetime import datetime

app = FastAPI(title="Industrial Smart Grid API")

# Load model and features
MODEL_PATH = 'models/peak_master_model.joblib'
FEATURES_PATH = 'models/feature_columns_peak_master.joblib'

if not os.path.exists(MODEL_PATH) or not os.path.exists(FEATURES_PATH):
    model = None
    feature_columns = []
else:
    model = joblib.load(MODEL_PATH)
    feature_columns = joblib.load(FEATURES_PATH)

# Load context for real-time feature engineering
dataset = pd.read_csv('data/smart_grid_dataset.csv')
dataset['Timestamp'] = pd.to_datetime(dataset['Timestamp'])

class TelemetryData(BaseModel):
    voltage: float
    reactive_power: float
    power_factor: float
    solar_power: float
    wind_power: float
    temperature: float
    humidity: float
    p_lag_1: float
    p_lag_2: float
    p_lag_3: float
    p_lag_4: float
    p_lag_8: float
    p_lag_12: float
    p_lag_16: float
    p_lag_24: float
    p_lag_96: float

@app.get("/")
async def root():
    return {"message": "Peak-Master API v2.0 Live"}

@app.get("/telemetry/latest")
async def get_latest_telemetry():
    """Simulates real-time telemetry with full context for the Peak-Master engine."""
    # We take the 200th-to-last row to simulate 'current' but with available history
    idx = -10 # Just for simulation diversity
    latest = dataset.iloc[idx].to_dict()
    
    # Contextual features for the UI to send back to /predict
    # In a real app, the backend would maintain state.
    return {
        "timestamp": latest['Timestamp'],
        "metrics": {
            "voltage": latest['Voltage (V)'],
            "power_consumption": latest['Power Consumption (kW)'],
            "solar_power": latest['Solar Power (kW)'],
            "wind_power": latest['Wind Power (kW)'],
            "reactive_power": latest['Reactive Power (kVAR)'],
            "power_factor": latest['Power Factor'],
            "temperature": latest['Temperature (°C)'],
            "humidity": latest['Humidity (%)']
        },
        "history": {
            "p_lag_1": dataset.iloc[idx-1]['Power Consumption (kW)'],
            "p_lag_2": dataset.iloc[idx-2]['Power Consumption (kW)'],
            "p_lag_3": dataset.iloc[idx-3]['Power Consumption (kW)'],
            "p_lag_4": dataset.iloc[idx-4]['Power Consumption (kW)'],
            "p_lag_8": dataset.iloc[idx-8]['Power Consumption (kW)'],
            "p_lag_12": dataset.iloc[idx-12]['Power Consumption (kW)'],
            "p_lag_16": dataset.iloc[idx-16]['Power Consumption (kW)'],
            "p_lag_24": dataset.iloc[idx-24]['Power Consumption (kW)'],
            "p_lag_96": dataset.iloc[idx-96]['Power Consumption (kW)']
        },
        "alerts": []
    }

@app.post("/predict")
async def predict_consumption(data: TelemetryData):
    if model is None:
        raise HTTPException(status_code=500, detail="Peak-Master model not found.")
    
    now = datetime.now()
    # Cyclic
    hour_sin = np.sin(2 * np.pi * now.hour / 24)
    hour_cos = np.cos(2 * np.pi * now.hour / 24)
    day_sin = np.sin(2 * np.pi * now.weekday() / 7)
    day_cos = np.cos(2 * np.pi * now.weekday() / 7)
    
    # Derived features
    v1 = data.p_lag_1 - data.p_lag_2
    v2 = data.p_lag_1 - data.p_lag_4
    accel = v1 - (data.p_lag_2 - data.p_lag_3)
    
    # Rolling (simulated)
    lags = [data.p_lag_1, data.p_lag_2, data.p_lag_3, data.p_lag_4]
    p_roll_max_4 = max(lags)
    p_roll_std_4 = np.std(lags)
    
    input_df = pd.DataFrame([{
        'Voltage (V)': data.voltage,
        'Reactive Power (kVAR)': data.reactive_power,
        'Power Factor': data.power_factor,
        'Solar Power (kW)': data.solar_power,
        'Wind Power (kW)': data.wind_power,
        'Temperature (°C)': data.temperature,
        'hour_sin': hour_sin,
        'hour_cos': hour_cos,
        'day_sin': day_sin,
        'day_cos': day_cos,
        'p_lag_1': data.p_lag_1,
        'p_lag_2': data.p_lag_2,
        'p_lag_4': data.p_lag_4,
        'p_lag_8': data.p_lag_8,
        'p_lag_96': data.p_lag_96,
        'v1': v1,
        'v2': v2,
        'accel': accel,
        'p_roll_max_4': p_roll_max_4,
        'p_roll_std_4': p_roll_std_4
    }])
    
    input_df = input_df[feature_columns]
    prediction = model.predict(input_df)[0]
    return {"predicted_consumption_kw": float(prediction)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
