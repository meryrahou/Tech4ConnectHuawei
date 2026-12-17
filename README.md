![Tech4Connect Hero Banner](./docs/hero_banner.png)

# Tech4Connect Huawei — AI-Driven Industrial Energy Platform

A full-stack dashboard that turns industrial and smart-grid telemetry into forecasts, anomaly alerts, predictive-maintenance scores and energy-saving rescheduling suggestions, built for a time-boxed competition demo (March 2026).

## What it does

- **Load forecasting**: a PyTorch time-series Transformer predicts the next 24 hours of power demand from the smart-grid dataset (R² ≈ 0.994, MAPE ≈ 3.0% on the evaluation run in `notebooks/call_model_forecasting.ipynb`).
- **Grid anomaly detection**: an autoencoder scores voltage/current readings ("network quality") and flags overloads and fluctuations.
- **Predictive maintenance**: a Cox proportional-hazards model (concordance 0.80) gives survival probability / remaining useful life, and a stacking classifier (Random Forest, LightGBM, XGBoost; test F1 96.5% in `notebooks/predictive-maintenance-Model04.ipynb`) predicts machine failure.
- **Rescheduling hub**: an optimization model proposes load-shifting actions that can be accepted or rejected from the UI.
- **Simulated live sensors**: the backend picks 15 machines from the predictive-maintenance dataset and updates them as a live feed.

Some dashboard panels (factory micro-grid, CO2 gauge, efficiency radar, action log, etc.) use static mock data; [`docs/platform_architecture.md`](./docs/platform_architecture.md) maps every UI element to its real or mocked data source.

## Architecture

```mermaid
graph TD
    subgraph "Frontend (Vite + React)"
        UI["System Overview"]
        PM["Predictive Maintenance"]
        AS["AI Strategy"]
        Hub["Rescheduling Hub"]
    end

    subgraph "Backend (FastAPI)"
        API["/api/v1 routes"]
        Sim["Live sensor simulator"]

        subgraph "AI inference layer"
            Trans["Transformer (forecasting)"]
            AE["Autoencoder (anomalies)"]
            Cox["Cox PH + stacking (maintenance)"]
            Opt["Optimization model"]
        end
    end

    subgraph "Data & models"
        DS["AI4I 2020 predictive maintenance + smart grid CSVs"]
        ML["Serialized PyTorch / joblib / pickle models"]
    end

    UI & PM & AS & Hub <--> API
    API <--> Sim
    Sim <--> DS
    API <--> Trans & AE & Cox & Opt
    Trans & AE & Cox & Opt <--> ML
```

## Tech stack

- **Backend**: Python 3.12+, FastAPI, Uvicorn, PyTorch, scikit-learn, lifelines, LightGBM, XGBoost, pandas
- **Frontend**: React 19, Vite, Tailwind CSS, Recharts, Axios, lucide-react
- **Deployment**: Render (backend, `render.yaml`) and Vercel (frontend)

## Project structure

```
backend/
  app/main.py          FastAPI app and /api/v1 routes
  app/ai/              model adapters: forecasting, anomaly detector, maintenance engine, optimization, sensors
  requirements.txt
frontend/              Vite + React app (pages: Overview, PredictiveMaintenance, AIStrategy, ReschedulingHub)
data/                  predictive_maintenance.csv, smart_grid_dataset.csv
models/                trained models loaded by the backend (.pt, .pkl, .joblib)
notebooks/             training / evaluation notebooks
scripts/export_models.py  retrains and exports the maintenance models
docs/                  demo scenario, presenter script, walkthrough, deployment guide, architecture
render.yaml            Render blueprint for the backend
```

## Run it locally

Prerequisites: Python 3.12+ (the pinned requirements need it; tested with 3.14) and Node.js 20.19+ or 22.12+ (required by Vite 7).

```bash
# Terminal 1: backend (http://localhost:8000)
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload        # API docs at http://localhost:8000/docs

# Terminal 2: frontend (Vite dev server, http://localhost:5173)
cd frontend
npm install
npm run dev
```

The frontend calls `http://localhost:8000/api/v1` by default. To point it at another backend, set `VITE_API_URL` (for example in `frontend/.env.local`).

## Deployment

See [`docs/deployment_guide.md`](./docs/deployment_guide.md): backend on Render from `render.yaml` (start command `uvicorn backend.app.main:app`), frontend on Vercel with `VITE_API_URL` set to the backend URL.

## Demo materials

1. **[Presenter Script](./docs/presenter_script.md)**: a 3-minute guide for the live demo recording.
2. **[Demo Scenario](./docs/demo_scenario.md)**: card-by-card walkthrough of the demo.
3. **[Solution Walkthrough](./docs/walkthrough.md)**: feature breakdown.
4. **[Platform Architecture](./docs/platform_architecture.md)**: every UI feature mapped to its backend data source.

## Status

Competition / demo project, built March 6–8, 2026. Not maintained.
