# Platform Architecture & Data Mapping

This document outlines the pages of the Tech4Connect Huawei platform, the information they display, and the data sources they utilize.

## 1. Dashboard Page

**Purpose**: Centralized overview of grid health, factory performance, and real-time alerts.

| Feature                  | Info Displayed                                                                  | Data Source                                    |
| :----------------------- | :------------------------------------------------------------------------------ | :--------------------------------------------- |
| **Factory Micro-grid**   | Status and load of 18+ individual machines (M-101 to M-118).                    | `Static Mockup` (Hardcoded in `Dashboard.jsx`) |
| **Global KPIs**          | Active Meters, Online Status, Avg Consumption, CO2 Saved.                       | `Backend API`: `/api/v1/dashboard/kpis`        |
| **Measurement Analysis** | 24h chart of Energy Consumption, Injection, and Distribution.                   | `Static Mockup` (Recharts `data` array)        |
| **Real-time Alerts**     | List of critical grid events (e.g., "High consumption", "Transformer Offline"). | `Backend API`: `/api/v1/alerts`                |
| **CO2 Emission**         | Gauge showing 92.1% performance and KT saved.                                   | `Static Mockup`                                |

---

## 2. Sensors & Meters Page

**Purpose**: Detailed technical monitoring of individual IoT meters and advanced predictive maintenance.

| Feature               | Info Displayed                                                                         | Data Source                                                                   |
| :-------------------- | :------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------- |
| **Meters List**       | Table showing Identifier (TR-204), Load, Voltage, and Status.                          | `Backend API`: `/api/v1/sensors`                                              |
| **Voltage Profile**   | 24h Area Chart of voltage fluctuations for the selected sensor.                        | `Static Mockup` (Chart data array)                                            |
| **Predictive RUL**    | **Survival Probability (0-100%)**, **RUL (Minutes)**, and **Failure Mode Prediction**. | `Backend API`: `/api/v1/predict/maintenance` (Powered by **Model 04 Engine**) |
| **Anomaly Detection** | Contextual insights on energy theft or technical faults.                               | `Static Mockup` / Integrated with AI Engine                                   |

---

## 3. AI Optimization Page

**Purpose**: High-level forecasting and comparison of "Before vs After" AI optimization scenarios.

| Feature                | Info Displayed                                                                 | Data Source                              |
| :--------------------- | :----------------------------------------------------------------------------- | :--------------------------------------- |
| **Optimization KPIs**  | Peak reduction, Energy saved, Time saved, Load shedding stats.                 | `Static Mockup`                          |
| **Efficiency Radar**   | Comparison of Energy Use, Peaks, Power, and Time (Before vs After).            | `Static Mockup` (RadarChart data)        |
| **Machine Comparison** | Bar chart showing efficiency gains per machine type (Oven, Engine, Fan).       | `Static Mockup`                          |
| **Gridz Insights**     | AI-generated summary of system demand (4520 MW) and renewable share.           | `Static Mockup` (Natural language block) |
| **Action Table**       | Log of specific machine changes (e.g., "Active hours change: 13:00 -> 14:00"). | `Static Mockup`                          |

---

## Data Integration Summary

| Category           | Endpoint / Source                           | Description                                                                                   |
| :----------------- | :------------------------------------------ | :-------------------------------------------------------------------------------------------- |
| **Backend API**    | `localhost:8000/api/v1/*`                   | Provides live sensor lists, grid KPIs, and alerts.                                            |
| **AI Engine**      | `localhost:8000/api/v1/predict/maintenance` | **Model 04 Integration**: Runs Cox PH and XGBoost inference on-demand.                        |
| **Static Mockups** | Internal React State                        | Used for chart visuals and specific page overlays that are not yet persisted in the database. |
