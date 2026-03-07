import os
import numpy as np
import pandas as pd
from datetime import datetime
from .optimization_engine import optimization_engine

# Path to the predictive maintenance dataset to pick some machine names
DATA_PATH = os.path.join(os.path.dirname(__file__), "../../../data/predictive_maintenance.csv")

# Global state to hold generated propositions
_propositions = []

def _generate_grid_state(hour):
    """
    Simulates a grid state for a specific hour of the day.
    """
    # Patterns based on hour
    is_peak = 8 <= hour <= 10 or 17 <= hour <= 21
    is_solar = 8 <= hour <= 18
    
    demand = 80 + np.random.uniform(0, 40)
    if is_peak: demand += 30
    
    solar = 0.0
    if is_solar:
        # Sine wave like peak at NOON (12)
        solar = max(0, 50 * np.sin(np.pi * (hour - 8) / 10))
    
    price = 45 + np.random.uniform(0, 20)
    if is_peak: price *= 1.8
    if solar > 40: price *= 0.7 # Solar surplus drops price
    
    battery = 50 + np.random.uniform(-10, 10)
    if solar > 40: battery += 20
    if is_peak and solar < 10: battery -= 30
    
    return {
        "demand_MW": round(demand, 1),
        "solar_MW": round(solar, 1),
        "electricity_price": round(price, 1),
        "battery_level": round(max(0, min(100, battery)), 1),
        "power_factor": round(75 + np.random.uniform(0, 15), 1),
        "grid_stress": round(0.4 + (demand / 200) + (0.2 if is_peak else 0), 2),
        "hour": hour,
        "carbon_intensity": round(300 + (demand * 2) - (solar * 3), 1)
    }

def refresh_propositions():
    """
    Simulates upcoming grid states for the next 6 hours and generates propositions
    using the AI engine.
    """
    global _propositions
    
    # Load some machine names if possible
    machines = ["Compressor", "Robot Arm", "Industrial Oven", "Conveyor Belt", "HVAC System", "M-101", "M-105", "M-118"]
    if os.path.exists(DATA_PATH):
        try:
            df = pd.read_csv(DATA_PATH)
            machines = df['Product ID'].sample(n=10).tolist()
        except:
            pass

    new_props = []
    now_hour = datetime.now().hour
    
    # Evaluate the next 6 hours
    for i in range(1, 7):
        target_hour = (now_hour + i) % 24
        state = _generate_grid_state(target_hour)
        recommendation = optimization_engine.get_recommendation(state)
        
        # Only create a proposition if the AI suggests an action (not a neutral one)
        # Assuming model outputs specific strings like "Shift load", "Optimize", etc.
        # Based on notebook, example was "Shift flexible load to off-peak"
        
        if recommendation and "Analyze" not in recommendation:
            machine = np.random.choice(machines)
            
            # Format time strings
            start_time = f"{target_hour:02d}:00"
            end_time = f"{(target_hour + 2) % 24:02d}:00"
            
            # Estimate of impact
            impact = f"-{round(np.random.uniform(50, 300), 1)}kWh"
            if "carbon" in recommendation.lower():
                impact = f"-{round(np.random.uniform(10, 50), 1)}kg CO2"
            
            prop = {
                "id": f"PROP-{100 + i + now_hour}",
                "machine": f"{machine}",
                "currentSlot": f"{start_time} - {end_time}",
                "proposedSlot": "Evaluating...", # UI can handle this
                "logic": recommendation,
                "impact": impact,
                "status": "pending",
                "grid_state": state # To show details if needed
            }
            
            # Logic for proposed slot based on the recommendation
            if "off-peak" in recommendation.lower():
                prop["proposedSlot"] = "22:00 - 02:00"
            elif "solar" in recommendation.lower():
                prop["proposedSlot"] = "11:00 - 14:00"
            else:
                prop["proposedSlot"] = "Next available window"
                
            new_props.append(prop)
            
    _propositions = new_props
    return _propositions

def get_propositions():
    global _propositions
    if not _propositions:
        refresh_propositions()
    return _propositions

def set_proposition_status(prop_id, status):
    """
    Updates the status of a specific proposition.
    """
    global _propositions
    for p in _propositions:
        if p['id'] == prop_id:
            p['status'] = status
            return True
    return False

