import os
import joblib
import pandas as pd
import numpy as np

# Paths relative to this file
MODEL_DIR = os.path.join(os.path.dirname(__file__), "../../../models")
MODEL_PATH = os.path.join(MODEL_DIR, "smart_grid_model.pkl")
SCALER_PATH = os.path.join(MODEL_DIR, "scaler.pkl")
FEATURES_PATH = os.path.join(MODEL_DIR, "features.pkl")

class OptimizationEngine:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.features = None
        self._load_resources()

    def _load_resources(self):
        try:
            if os.path.exists(MODEL_PATH):
                self.model = joblib.load(MODEL_PATH)
            if os.path.exists(SCALER_PATH):
                self.scaler = joblib.load(SCALER_PATH)
            if os.path.exists(FEATURES_PATH):
                self.features = joblib.load(FEATURES_PATH)
            print("Optimization Engine: Models and scalers loaded successfully.")
        except Exception as e:
            print(f"Error loading optimization engine resources: {e}")

    def get_recommendation(self, grid_data: dict):
        """
        Runs inference on the provided grid data dictionary.
        Expected keys: demand_MW, solar_MW, electricity_price, battery_level, 
        power_factor, grid_stress, hour, carbon_intensity
        """
        if self.model is None or self.scaler is None or self.features is None:
            return "Analyze grid state"

        try:
            df = pd.DataFrame([grid_data])
            # Ensure all features are present
            for f in self.features:
                if f not in df.columns:
                    df[f] = 0.0
            
            X = self.scaler.transform(df[self.features])
            prediction = self.model.predict(X)
            return str(prediction[0])
        except Exception as e:
            print(f"Inference error in OptimizationEngine: {e}")
            return "Optimize system parameters"

# Singleton instance
optimization_engine = OptimizationEngine()
