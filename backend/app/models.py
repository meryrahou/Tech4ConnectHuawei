from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
import datetime

Base = declarative_base()

class Sensor(Base):
    __tablename__ = "sensors"
    id = Column(Integer, primary_key=True, index=True)
    identifier = Column(String, unique=True, index=True) # e.g., TR-204
    sensor_code = Column(String) # e.g., SEN-001
    status = Column(String) # Active, InActive
    sector = Column(String) # Industrial Zone A, Residential Block B, etc.
    type = Column(String) # Transformer, Meter, Solar, Wind
    readings = relationship("Reading", back_populates="sensor")

class Reading(Base):
    __tablename__ = "readings"
    id = Column(Integer, primary_key=True, index=True)
    sensor_id = Column(Integer, ForeignKey("sensors.id"))
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    voltage = Column(Float)
    load = Column(Float) # kW or kWh
    current = Column(Float)
    reactive_power = Column(Float)
    power_factor = Column(Float)
    temperature = Column(Float)
    humidity = Column(Float)
    sensor = relationship("Sensor", back_populates="readings")

class Anomaly(Base):
    __tablename__ = "anomalies"
    id = Column(Integer, primary_key=True, index=True)
    sensor_id = Column(Integer, ForeignKey("sensors.id"))
    type = Column(String) # Overload, Voltage Fluctuation, Fault
    severity = Column(String) # Critical, Medium, Low
    description = Column(String)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    is_resolved = Column(Boolean, default=False)

class KPI(Base):
    __tablename__ = "kpis"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String) # electricity_price, solar_generation, total_consumption
    value = Column(Float)
    unit = Column(String)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
