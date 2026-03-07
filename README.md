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
│   └── predictive_maintenance.csv             ← AI4I 2020 dataset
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

## Models

| Model                                         | Type                   | Output                           |
| :-------------------------------------------- | :--------------------- | :------------------------------- |
| Cox Proportional Hazards                      | Survival Analysis      | Survival curve per machine (RUL) |
| LightGBM / XGBoost / Random Forest + 5 others | Multi-class Classifier | Failure mode probability         |
| Stacking Meta-Classifier (LGBM + RFC → LR)    | Ensemble               | Final: TWF / HDF / PWF / OSF     |

---

## Dataset

**AI4I 2020 Predictive Maintenance Dataset** — UCI Machine Learning Repository  
Columns: `Air_temperature`, `Process_temperature`, `Rotational_speed`, `Torque`, `Tool_wear`, `Type`, `Machine_failure`, `TWF`, `HDF`, `PWF`, `OSF`, `RNF`
