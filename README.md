# Tech4Connect Huawei — Predictive Maintenance (Model 04)

> **Goal**: Predict _when_ and _what type_ of failure will occur in industrial equipment, using the AI4I 2020 Predictive Maintenance dataset.

---

## Repository Structure

```
Tech4ConnectHuawei/
│
├── notebooks/
│   ├── predictive-maintenance-Model04.ipynb   ← Main notebook (run this)
│   └── reference/                             ← Inspiration notebooks (reference only)
│
├── data/
│   ├── predictive_maintenance.csv             ← AI4I 2020 dataset
│   └── Second_dataset.csv                     ← Duplicate dataset
│
├── models/
│   ├── cox_model.pkl                          ← Trained Survival model
│   ├── stacking_model.joblib                  ← Trained Failure Mode model
│   └── scaler.joblib                          ← Fitted Scaler
│
├── docs/
│   └── Task.md                                ← Project task breakdown
│
└── README.md
```

---

## How to Run

```bash
# 1. Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate

# 2. Install dependencies (handled automatically inside the notebook)
pip install jupyter

# 3. Launch notebook
jupyter notebook notebooks/predictive-maintenance-Model04.ipynb
```

---

## Models & Deployment

The trained models are serialized in the `models/` directory for use in the FastAPI backend or dashboard.

| File                           | Library  | Purpose                                           |
| :----------------------------- | :------- | :------------------------------------------------ |
| `models/cox_model.pkl`         | `pickle` | Survival / Remaining Useful Life (Cox PH)         |
| `models/stacking_model.joblib` | `joblib` | Failure Mode Classification (Stacking Meta-Model) |
| `models/scaler.joblib`         | `joblib` | Input feature scaling                             |

### How to Load

```python
import joblib
import pickle

# Load classifier & scaler
stacker = joblib.load('models/stacking_model.joblib')
scaler = joblib.load('models/scaler.joblib')

# Load Cox model
with open('models/cox_model.pkl', 'rb') as f:
    cph = pickle.load(f)
```

---

## What the Notebook Does

| Phase       | Description                                                                                        |
| :---------- | :------------------------------------------------------------------------------------------------- |
| **Phase 1** | Environment setup + dependency installation                                                        |
| **Phase 2** | Data loading, renaming, failure flag extraction                                                    |
| **Phase 3** | 10-section Exploratory Data Analysis (pairplots, heatmaps, 3D PCA, failure probability curves)     |
| **Phase 4** | Cox Proportional Hazards survival model → **Remaining Useful Life** prediction                     |
| **Phase 5** | 8-model competition + Stacking meta-classifier → **Failure Mode** classification (TWF/HDF/PWF/OSF) |
| **Phase 6** | Confusion matrix + feature importances                                                             |
| **Phase 7** | Summary tables + 5 live test cases with predictions                                                |

---

## Dataset

**AI4I 2020 Predictive Maintenance Dataset** — UCI Machine Learning Repository  
Columns: `Air_temperature`, `Process_temperature`, `Rotational_speed`, `Torque`, `Tool_wear`, `Type`, `Machine_failure`, `TWF`, `HDF`, `PWF`, `OSF`, `RNF`
