from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import create_engine
from . import models
from .models import Base
from .ai import engine as ai_engine
from pydantic import BaseModel

SQLALCHEMY_DATABASE_URL = "sqlite:///./sql_app.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Smart Grid AI API")

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Smart Grid AI Platform API is running"}

@app.get("/api/v1/dashboard/kpis")
async def get_kpis():
    # Placeholder for live data
    return {
        "active_meters": 40689,
        "online_status": 98.28,
        "detected_anomalies": 14,
        "avg_consumption": 4.2,
        "total_generated": 145,
        "renewable_share": 41,
        "co2_saved": 1.49
    }

@app.get("/api/v1/sensors")
async def get_sensors():
    # Base sensor data
    sensor_list = [
        {"id": 1, "identifier": "TR-204", "sensor": "Normal", "status": "Active", "sector": "Industrial Zone A",
         "air_temp": 298.1, "proc_temp": 309.0, "rpm": 1500, "torque": 40.0, "tool_wear": 10, "type_mapped": 1},
        {"id": 2, "identifier": "SR-224", "sensor": "OSF Risk", "status": "Active", "sector": "Industrial Zone A",
         "air_temp": 300.5, "proc_temp": 312.0, "rpm": 1200, "torque": 68.0, "tool_wear": 220, "type_mapped": 0},
        {"id": 3, "identifier": "SM-1003", "sensor": "HDF Risk", "status": "Active", "sector": "Residential Block B",
         "air_temp": 295.0, "proc_temp": 315.0, "rpm": 1400, "torque": 35.0, "tool_wear": 80, "type_mapped": 2},
        {"id": 4, "identifier": "CP-401", "sensor": "PWF Risk", "status": "Active", "sector": "Industrial Zone B",
         "air_temp": 299.0, "proc_temp": 310.0, "rpm": 600, "torque": 72.0, "tool_wear": 50, "type_mapped": 1},
        {"id": 5, "identifier": "RB-012", "sensor": "TWF Risk", "status": "Active", "sector": "Sector 4",
         "air_temp": 298.0, "proc_temp": 309.5, "rpm": 1490, "torque": 42.0, "tool_wear": 250, "type_mapped": 0},
    ]

    # Enrich each sensor with real XGBoost AI health classification
    enriched = []
    for s in sensor_list:
        try:
            result = ai_engine.predict_maintenance_status({
                "Air_temperature":    s["air_temp"],
                "Process_temperature": s["proc_temp"],
                "Rotational_speed":   s["rpm"],
                "Torque":             s["torque"],
                "Tool_wear":          s["tool_wear"],
                "Type_mapped":        s["type_mapped"],
            })
            prob = result.get("survival_probability", 1.0)
            if prob >= 0.70:
                health = "Healthy"
            elif prob >= 0.30:
                health = "Warning"
            else:
                health = "Failing"
            s["health"]       = health
            s["failure_mode"] = result.get("failure_mode", "Normal")
            s["survival_pct"] = round(prob * 100, 1)
        except Exception:
            s["health"]       = "Unknown"
            s["failure_mode"] = "N/A"
            s["survival_pct"] = None
        enriched.append(s)

    return enriched

from .ai.forecast_adapter import get_forecast_kpis

@app.get("/api/v1/forecast/kpis")
async def get_forecast():
    """
    Returns the deeply calculated KPI data from the AI Smart Grid Forecasting model.
    """
    try:
        results = get_forecast_kpis()
        if "error" in results:
            raise HTTPException(status_code=500, detail=results["error"])
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/alerts")
async def get_alerts():
    return [
        {"id": 1, "type": "High consumption", "target": "Sector 3", "severity": "Critical", "time": "2 min ago"},
        {"id": 2, "type": "Transformer T-042 offline", "target": "Industrial Zone B", "severity": "Critical", "time": "5 min ago"},
    ]

# New Model 04 Predictive Maintenance Endpoint
class MaintenanceInput(BaseModel):
    Air_temperature: float
    Process_temperature: float
    Rotational_speed: float
    Torque: float
    Tool_wear: float
    Type_mapped: int # L:0, M:1, H:2

@app.post("/api/v1/predict/maintenance")
async def predict_maintenance(data: MaintenanceInput):
    """
    Endpoint to trigger Model 04 inference (RUL + Failure Mode).
    """
    try:
        results = ai_engine.predict_maintenance_status(data.dict())
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# AI Rescheduling Optimization Endpoints
class OptimizationAction(BaseModel):
    proposition_id: str
    action: str # 'accept' or 'reject'

@app.get("/api/v1/optimization/propositions")
async def get_optimization_propositions():
    return [
        { 
            "id": "PROP-001", 
            "machine": "Compressor M-101", 
            "currentSlot": "14:00 - 16:00", 
            "proposedSlot": "22:00 - 00:00", 
            "logic": "Shift to off-peak hours to reduce energy cost by 18%.",
            "impact": "-240kWh",
            "status": "pending"
        },
        { 
            "id": "PROP-002", 
            "machine": "Robot Arm M-105", 
            "currentSlot": "09:00 - 11:00", 
            "proposedSlot": "11:30 - 13:30", 
            "logic": "Avoid peak grid demand period (08:00 - 10:00).",
            "impact": "Grid Stability",
            "status": "pending"
        },
        { 
            "id": "PROP-003", 
            "machine": "Oven M-118", 
            "currentSlot": "18:00 - 21:00", 
            "proposedSlot": "02:00 - 05:00", 
            "logic": "Utilize excess solar battery storage during night.",
            "impact": "100% Renewable",
            "status": "pending"
        }
    ]

@app.post("/api/v1/optimization/action")
async def perform_optimization_action(data: OptimizationAction):
    # Log the action and simulate a success
    print(f"Admin Action: {data.action} for {data.proposition_id}")
    return {"status": "success", "message": f"Proposition {data.proposition_id} {data.action}ed."}
