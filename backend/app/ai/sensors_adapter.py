import os
import pandas as pd
import numpy as np
from datetime import datetime
import json

# Paths relative to this file
DATA_PATH = os.path.join(os.path.dirname(__file__), "../../../data/predictive_maintenance.csv")

# Global state to hold the "live" sensors in memory
_live_sensors = []
_target_sensor_count = 15

def _load_initial_sensors():
    """
    Loads 15 distinct machines from the CSV.
    We try to pick a mix: mostly healthy, a few with high tool wear or risk.
    """
    global _live_sensors
    if not os.path.exists(DATA_PATH):
        # Fallback if dataset is missing
        return []
        
    df = pd.read_csv(DATA_PATH)
    
    # Let's map the Failure Type to a 'sensor' status string for the UI
    # And map 'Type' (L, M, H) to int
    type_map = {'L': 0, 'M': 1, 'H': 2}
    
    def determine_status(row):
        ftype = str(row.get('Failure Type', 'No Failure'))
        if ftype == 'No Failure':
            if row.get('Tool wear [min]', 0) > 200:
                return 'Wear Warning'
            return 'Normal'
        return f"{ftype} Risk"

    # Select some varied rows (e.g., 10 normal, 5 failures/high wear if possible)
    failures = df[df['Failure Type'] != 'No Failure']
    normal = df[df['Failure Type'] == 'No Failure']
    
    selected_indices = []
    num_failures_to_pick = min(5, len(failures))
    num_normal_to_pick = _target_sensor_count - num_failures_to_pick
    
    if num_failures_to_pick > 0:
        selected_indices.extend(failures.sample(n=num_failures_to_pick).index.tolist())
    if num_normal_to_pick > 0:
        selected_indices.extend(normal.sample(n=num_normal_to_pick).index.tolist())
        
    selected_df = df.loc[selected_indices].reset_index(drop=True)
    
    sensors = []
    # Assign some mock sectors
    sectors = ["Industrial Zone A", "Industrial Zone B", "Residential Block B", "Sector 4", "Machining Bay 1", "Assembly Line C", "Thermal Process", "Logistics Hub"]
    
    for idx, row in selected_df.iterrows():
        machine_type = row['Type']
        type_mapped = type_map.get(machine_type, 1)
        
        sensor = {
            "id": idx + 1,
            "identifier": row['Product ID'],
            "sensor": determine_status(row),
            "status": "Active",
            "sector": np.random.choice(sectors),
            "air_temp": row['Air temperature [K]'],
            "proc_temp": row['Process temperature [K]'],
            "rpm": row['Rotational speed [rpm]'],
            "torque": row['Torque [Nm]'],
            "tool_wear": row['Tool wear [min]'],
            "type_mapped": type_mapped,
            "failure_type": row.get('Failure Type', 'No Failure') # Keep raw for internal tracking
        }
        sensors.append(sensor)
        
    _live_sensors = sensors
    return _live_sensors

from .engine import predict_maintenance_status

def get_live_sensors():
    """
    Returns the current state of the sensors, applying a small random walk to the telemetry.
    """
    global _live_sensors
    if not _live_sensors:
        _load_initial_sensors()
        
    # If still empty (e.g. no CSV), return empty list (let main.py handle fallback if it wants)
    if not _live_sensors:
        return []
        
    # Apply jitter to simulate live data
    for s in _live_sensors:
        # Random walk for continuous metrics
        s['air_temp'] = round(s['air_temp'] + np.random.uniform(-0.1, 0.1), 1)
        s['proc_temp'] = round(s['proc_temp'] + np.random.uniform(-0.1, 0.1), 1)
        s['rpm'] = int(max(0, s['rpm'] + np.random.uniform(-5, 5)))
        s['torque'] = round(max(0.0, s['torque'] + np.random.uniform(-0.5, 0.5)), 1)
        
        # Tool wear increases very slowly over time (e.g. 10% chance to increment by 1 per poll)
        if np.random.rand() > 0.90:
            s['tool_wear'] += 1
            
        # Re-evaluate status if tool wear changed
        if s['failure_type'] == 'No Failure' and s['tool_wear'] > 200:
             s['sensor'] = 'Wear Warning'

        # Compute pure live ML Inference for Table accuracy
        ml_input = {
            "Air_temperature": s['air_temp'],
            "Process_temperature": s['proc_temp'],
            "Rotational_speed": s['rpm'],
            "Torque": s['torque'],
            "Tool_wear": s['tool_wear'],
            "Type_mapped": s['type_mapped']
        }
        try:
            res = predict_maintenance_status(ml_input)
            prob = res.get('survival_probability_50min', 100)
            if prob >= 70:
                s['ml_health'] = 'Healthy'
            elif prob >= 30:
                s['ml_health'] = 'Warning'
            else:
                s['ml_health'] = 'Failing'
        except Exception:
            s['ml_health'] = 'Healthy'

    return _live_sensors
