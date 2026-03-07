# Tech4Connect Huawei — AI-Driven Industrial Platform

A unified, full-stack platform for industrial equipment monitoring, smart-grid optimization, and predictive maintenance. This project integrates a modern FastAPI backend with a React dashboard, powered by a multi-model ML engine.

---

## 🚀 Key AI Features

### 1. Predictive Maintenance (Model 04)

- **Remaining Useful Life (RUL)**: Predicts survival probability using a **Cox Proportional Hazards** model.
- **Failure Classification**: Identifies specific failure modes (Tool Wear, Heat Dissipation, etc.) using a **Stacking Ensemble Regressor**.
- **Live Telemetry**: Streamed from the C-MAPSS dataset with real-time ML re-evaluation.

### 2. Smart Grid Analytics

- **Load Forecasting**: 24-hour rolling demand forecast using a **PyTorch Time-Series Transformer**.
- **Power Quality Monitoring**: Real-time anomaly detection (Voltage spikes, Current surges) powered by a **PyTorch Convolutional Autoencoder**.
- **Dynamic Optimization**: Decision-support engine (`smart_grid_model.pkl`) that suggests load-shifting propositions to reduce energy costs and carbon footprint.

---

## 📂 Repository Structure

```
Tech4ConnectHuawei/
├── backend/                   ← FastAPI Server & AI Adapter layer
│   └── app/
│       ├── ai/                ← Specialized ML Adapters
│       │   ├── engine.py           ← Predictive Maintenance Inference
│       │   ├── anomaly_detector.py ← Autoencoder Quality Monitor
│       │   ├── forecast_adapter.py ← Rolling Forecast Loop
│       │   ├── optimization_adapter.py ← Decision Engine Simulation
│       │   └── dashboard_adapter.py    ← KPI & Alert Aggregator
│       └── main.py            ← Unified API Gateway
│
├── frontend/                  ← Vite + React + Tailwind Dashboard
│   └── src/
│       ├── pages/             ← Modular UI Views (Maintenance, Grid, Hub)
│       └── utils/api.js       ← Centralized Axios API client
│
├── models/                    ← Serialized ML Model Checkpoints (.pkl, .joblib, .pt)
├── data/                      ← Industrial Telemetry Datasets (CSV)
└── docs/                      ← Project Documentation & Walkthroughs
```

---

## 🛠️ Getting Started

### 1. Prerequisites

- Python 3.10+
- Node.js 18+

### 2. Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

---

## 📜 Documentation

- [Solution Walkthrough](./docs/walkthrough.md): Proof of work and recordings of live AI features.
- [AI Integration Plan](./docs/implementation_plan.md): Technical details of the ML pipeline.
