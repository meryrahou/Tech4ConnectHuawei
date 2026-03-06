# Industrial Smart Grid: Core Monitoring & Predictive System

## MVP Solution Specification

### 1. Project Overview

The **Industrial Smart Grid** system is a basic management platform for factory energy infrastructure. It integrates local renewable energy (Solar/Wind) with the national grid to provide factory operators with a clear view of their energy health and future consumption.

### 2. Core Functional Modules

#### A. Real-Time Telemetry Dashboard

- Monitoring of **Voltage (V)**, **Current (A)**, and **Power Consumption (kW)**.
- Live tracking of renewable generation from Solar Panels and Wind Turbines.
- Visual status of the National Grid supply.

#### B. Basic Energy Forecasting

- A Machine Learning model (XGBoost) that predicts total power consumption for the next hour based on historical trends.
- Helps factory managers plan heavy machine operations during low-cost or high-solar windows.

#### C. Threshold-Based Anomaly Alerts

- **Overload Detection**: Real-time alerts when power consumption exceeds safety limits.
- **Grid Quality Monitoring**: Automatic warnings when `Voltage Fluctuation (%)` goes beyond normal operating ranges.
- **Fault Reporting**: Detailed logging of `Transformer Fault` events for immediate maintenance.

#### D. Sustainability Tracker

- Simple calculation of **CO2 Emissions Saved** by using solar power instead of the national grid.
- Daily summaries of "Green Energy" percentage.

---

### 3. Technical Stack

- **Dashboard**: React 19 / Vite with interactive charts.
- **Backend API**: FastAPI for serving data and predictions.
- **AI Core**: Scikit-Learn / XGBoost for basic time-series forecasting.
- **Data Source**: Industrial Load Monitoring Dataset (Kaggle).
