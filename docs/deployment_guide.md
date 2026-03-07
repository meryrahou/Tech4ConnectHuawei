# Full Stack Deployment Guide: Tech4Connect Huawei

This guide provides precise instructions for hosting your monorepo. Since you have AI models (some >80MB), we will use **Render.com** for the Backend/AI (better RAM limits for free tier) and **Vercel** for the Frontend.

---

## 🏗️ Phase 1: Prepare the Monorepo

You must ensure the backend can see the models in the cloud environment.

### 1. Update Frontend API Configuration

Modify `frontend/src/utils/api.js` to use an environment variable:

```javascript
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1",
  // ... rest of config
});
```

### 2. Create a Deployment Blueprint

Create a `render.yaml` in the root of your project:

```yaml
services:
  - type: web
    name: tech4connect-backend
    env: python
    buildCommand: pip install -r backend/requirements.txt
    startCommand: uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT
    envVars:
      - key: PYTHON_VERSION
        value: 3.10.0
```

---

## 🚀 Phase 2: Deploy the Backend (Render.com)

1. **Push your code to GitHub**.
2. Go to [Render.com](https://render.com) and sign in with GitHub.
3. Click **"New"** > **"Web Service"**.
4. Select your repository.
5. **Configuration**:
   - **Name**: `tech4connect-api`
   - **Root Directory**: (Leave blank - we need root access for the `/models` folder)
   - **Build Command**: `pip install -r backend/requirements.txt`
   - **Start Command**: `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`
6. Click **"Deploy"**.
7. **Important**: Copy your new service URL (e.g., `https://tech4connect-api.onrender.com`).

---

## 🎨 Phase 3: Deploy the Frontend (Vercel)

1. Go to [Vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **"Add New"** > **"Project"**.
3. Import your repository.
4. **Configuration**:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
5. **Environment Variables**:
   - Add a new variable:
     - **Key**: `VITE_API_URL`
     - **Value**: `https://tech4connect-api.onrender.com/api/v1` (The URL from Phase 2)
6. Click **"Deploy"**.

---

## 🛠️ Phase 4: Troubleshooting Models

If you see "Model Not Found" errors in the logs:

- **Paths**: The backend uses `../../../models`. In Render, ensure your build doesn't ignore the root models folder.
- **RAM**: If the 83MB model crashes the service, you may need to upgrade from the "Free" tier to the "Starter" tier ($7/mo) to get more RAM.

---

## ✅ Integration Summary

- **Frontend URL**: Managed by Vercel.
- **Backend API**: Managed by Render.
- **AI Models**: Hosted alongside the Backend on Render.
