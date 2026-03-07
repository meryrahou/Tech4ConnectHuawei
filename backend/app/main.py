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
    # Static data for UI prototype matching the provided designs
    return [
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
        {"id": 6, "identifier": "EX-505", "sensor": "Normal", "status": "Active", "sector": "Industrial Zone A", 
         "air_temp": 297.5, "proc_temp": 310.2, "rpm": 1450, "torque": 38.5, "tool_wear": 15, "type_mapped": 1},
        {"id": 7, "identifier": "BL-881", "sensor": "Normal", "status": "Maintenance", "sector": "Sector 2", 
         "air_temp": 296.0, "proc_temp": 308.0, "rpm": 0, "torque": 0.0, "tool_wear": 210, "type_mapped": 1},
        {"id": 8, "identifier": "CNC-01", "sensor": "HDF Risk", "status": "Active", "sector": "Machining Bay 1", 
         "air_temp": 301.2, "proc_temp": 316.5, "rpm": 2200, "torque": 25.0, "tool_wear": 180, "type_mapped": 2},
        {"id": 9, "identifier": "CNC-02", "sensor": "Normal", "status": "Active", "sector": "Machining Bay 1", 
         "air_temp": 298.8, "proc_temp": 309.1, "rpm": 2150, "torque": 24.5, "tool_wear": 45, "type_mapped": 2},
        {"id": 10, "identifier": "PM-332", "sensor": "OSF Risk", "status": "Active", "sector": "Assembly Line C", 
         "air_temp": 302.1, "proc_temp": 314.0, "rpm": 1100, "torque": 65.0, "tool_wear": 195, "type_mapped": 0},
        {"id": 11, "identifier": "PM-333", "sensor": "Normal", "status": "Active", "sector": "Assembly Line C", 
         "air_temp": 299.5, "proc_temp": 310.5, "rpm": 1150, "torque": 60.0, "tool_wear": 90, "type_mapped": 0},
        {"id": 12, "identifier": "HT-101", "sensor": "TWF Risk", "status": "Active", "sector": "Thermal Process", 
         "air_temp": 305.0, "proc_temp": 325.0, "rpm": 800, "torque": 30.0, "tool_wear": 235, "type_mapped": 1},
        {"id": 13, "identifier": "HT-102", "sensor": "Normal", "status": "Active", "sector": "Thermal Process", 
         "air_temp": 300.0, "proc_temp": 315.0, "rpm": 850, "torque": 28.0, "tool_wear": 120, "type_mapped": 1},
        {"id": 14, "identifier": "CV-901", "sensor": "Normal", "status": "Active", "sector": "Logistics Hub", 
         "air_temp": 296.5, "proc_temp": 305.5, "rpm": 500, "torque": 20.0, "tool_wear": 30, "type_mapped": 0},
        {"id": 15, "identifier": "CV-902", "sensor": "PWF Risk", "status": "Active", "sector": "Logistics Hub", 
         "air_temp": 299.8, "proc_temp": 311.2, "rpm": 480, "torque": 75.0, "tool_wear": 160, "type_mapped": 0},
    ]

from .ai.forecast_adapter import get_forecast_kpis
from .ai.anomaly_detector import get_network_quality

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

@app.get("/api/v1/network/quality")
async def get_network_quality_endpoint():
    """ Returns the real-time AI Autoencoder power quality assessment """
    try:
        results = get_network_quality()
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
