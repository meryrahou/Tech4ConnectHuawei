import pandas as pd
import numpy as np
import joblib
import pickle
import os
from lifelines import CoxPHFitter
from sklearn.ensemble import RandomForestClassifier, StackingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from imblearn.over_sampling import SMOTE
from sklearn.model_selection import train_test_split
import lightgbm as lgb
import xgboost as xgb

# 1. Load data
data_path = './data/predictive_maintenance.csv'
if not os.path.exists(data_path):
    data_path = './data/ai4i2020.csv'

df = pd.read_csv(data_path)
df.drop(columns=['UDI', 'Product ID'], inplace=True, errors='ignore')
df.rename(columns={
    'Air temperature [K]':      'Air_temperature',
    'Process temperature [K]':  'Process_temperature',
    'Rotational speed [rpm]':   'Rotational_speed',
    'Torque [Nm]':              'Torque',
    'Tool wear [min]':          'Tool_wear',
    'Machine failure':          'Machine_failure',
    'Target':                   'Machine_failure',
    'Failure Type':             'Failure_Type'
}, inplace=True)

# Failure type flags
if 'TWF' not in df.columns:
    df['TWF'] = (df['Failure_Type'] == 'Tool Wear Failure').astype(int)
    df['HDF'] = (df['Failure_Type'] == 'Heat Dissipation Failure').astype(int)
    df['PWF'] = (df['Failure_Type'] == 'Power Failure').astype(int)
    df['OSF'] = (df['Failure_Type'] == 'Overstrain Failure').astype(int)

# --- COX PH TRAINING ---
df_surv = df.copy()
df_surv = df_surv[df_surv['Failure_Type'] != 'Random Failures']
df_surv = df_surv[~((df_surv['Machine_failure'] == 1) & (df_surv['Failure_Type'] == 'No Failure'))]
df_surv['TTF'] = df_surv['Tool_wear']
df_surv['Event'] = df_surv['Machine_failure']
df_surv['Type_mapped'] = df_surv['Type'].map({'L': 0, 'M': 1, 'H': 2})

cox_df = df_surv[['Air_temperature', 'Process_temperature', 'Rotational_speed', 'Torque', 'Type_mapped', 'TTF', 'Event']].copy()
cph = CoxPHFitter(penalizer=0.5)
cph.fit(cox_df, duration_col='TTF', event_col='Event')

# Save Cox PH Model
with open('models/cox_model.pkl', 'wb') as f:
    pickle.dump(cph, f)

# --- CLASSIFIER TRAINING ---
fail_df = df[df['Machine_failure'] == 1].copy()
def get_failure_label(row):
    if row.get('TWF', 0) == 1: return 0
    if row.get('HDF', 0) == 1: return 1
    if row.get('PWF', 0) == 1: return 2
    if row.get('OSF', 0) == 1: return 3
    return -1

fail_df['Fail_Label'] = fail_df.apply(get_failure_label, axis=1)
fail_df = fail_df[fail_df['Fail_Label'] != -1]
fail_df['Type_mapped'] = fail_df['Type'].map({'L': 0, 'M': 1, 'H': 2})

FEATURE_COLS = ['Air_temperature', 'Process_temperature', 'Rotational_speed', 'Torque', 'Tool_wear', 'Type_mapped']
X = fail_df[FEATURE_COLS]
y = fail_df['Fail_Label']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)

smote = SMOTE(random_state=42)
X_train_res, y_train_res = smote.fit_resample(X_train_scaled, y_train)

# Stacking Classifier (LGBM + RFC -> LR)
estimators = [
    ('lgbm', lgb.LGBMClassifier(random_state=42, max_depth=3, reg_lambda=0.5)),
    ('rfc',  RandomForestClassifier(random_state=42, max_depth=3, min_samples_leaf=5))
]
stacker = StackingClassifier(
    estimators=estimators,
    final_estimator=LogisticRegression(C=0.05),
    cv=5
)
stacker.fit(X_train_res, y_train_res)

# Save Scaler and Stacker
joblib.dump(scaler, 'models/scaler.joblib')
joblib.dump(stacker, 'models/stacking_model.joblib')

print("Models exported to models/ directory successfully.")
