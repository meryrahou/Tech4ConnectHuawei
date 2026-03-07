# Tech4Connect Huawei — Predictive Maintenance Platform

A unified, full-stack platform for industrial equipment monitoring, anomaly detection, and predictive maintenance. This project integrates a modern FastAPI/React dashboard with an advanced machine learning engine (XGBoost + Cox Proportional Hazards).

---

## Repository Structure

```
Tech4ConnectHuawei/
├── backend/                   ← FastAPI Server & AI Engine
│   ├── app/
│   │   ├── ai/engine.py       ← Model 04 Integration (RUL + Failure Detection)
│   │   └── main.py            ← API Endpoints (/predict/maintenance)
│   └── requirements.txt       ← ML & Web dependencies
│
├── frontend/                  ← Vite + React + Tailwind Dashboard
│   ├── src/
│   │   ├── pages/Sensors.jsx  ← Real-time Machine Health & RUL Visualization
│   │   └── utils/api.js       ← API connection to Model 04
│   └── package.json
│
├── notebooks/                 ← Research & Development
│   └── predictive-maintenance-Model04.ipynb
│
├── models/                    ← Serialized ML Models
│   ├── cox_model.pkl
│   ├── stacking_model.joblib
│   └── scaler.joblib
│
├── data/                      ← Industrial Datasets
└── docs/                      ← Project Documentation
```

---

## Getting Started

### 1. Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

---

## Core Features

- **Real-time Monitoring**: Visualize sensor data (Voltage, Load, Temperature) in a sleek industrial dashboard.
- **Advanced AI Engine**:
  - **Remaining Useful Life (RUL)**: Predicts survival probability (0-100%) using Cox Proportional Hazards.
  - **Failure Mode Classification**: Identifies the specific trigger (TWF, HDF, PWF, OSF) using an XGBoost Stacking ensemble.
- **Predictive Analytics**: The "Sensors" page now shows a dedicated "Predictive RUL" panel for the selected machine, providing actionable maintenance insights.

---

## Documentation

- [Model 04 Walkthrough](./docs/walkthrough.md)
- [Task Progress](./docs/Task.md)
