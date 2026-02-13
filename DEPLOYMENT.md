# 🚀 Ganga Scavenger - Deployment Guide

## Backend Deployment (Render)

### Step 1: Render Dashboard Settings

Login to [Render](https://render.com) and create a new **Web Service**:

#### Basic Configuration
```
Name: ganga-scavenger-backend
Language: Node
Branch: main (or your default branch)
Region: Oregon / Singapore
Root Directory: backend
```

#### Build & Deploy Commands
```
Build Command: npm install
Start Command: npm start
```

#### Environment Variables
Add these in the "Environment" section:
```
PORT=3000
NODE_ENV=production
```

#### Advanced Settings (Optional)
```
Auto-Deploy: Yes
Health Check Path: /api/telemetry
Instance Type: Free (or Starter for better performance)
```

---

### Step 2: Connect Repository

1. Click **"Connect a repository"**
2. Authorize Render to access your GitHub account
3. Select your `Ganga-Scavenger` repository
4. Click **"Connect"**

---

### Step 3: Deploy

1. Review all settings
2. Click **"Create Web Service"**
3. Wait for deployment (usually 2-3 minutes)
4. Your backend will be live at: `https://ganga-scavenger-backend.onrender.com`

---

## Frontend Deployment (Vercel)

### Step 1: Update Backend URL

Before deploying frontend, update the API endpoint in your React app:

**File:** `ganga-web/src/config.js` (create if doesn't exist)
```javascript
export const API_URL = import.meta.env.PROD 
  ? 'https://ganga-scavenger-backend.onrender.com'
  : 'http://localhost:3000';
```

Then use this in your components:
```javascript
import { API_URL } from './config';

// Example usage
fetch(`${API_URL}/api/telemetry`)
```

### Step 2: Deploy to Vercel

```bash
cd ganga-web
npm install
vercel --prod
```

Or use Vercel Dashboard:
1. Go to [vercel.com](https://vercel.com)
2. Import your GitHub repository
3. Select `ganga-web` as root directory
4. Click **Deploy**

---

## Testing Deployment

### Test Backend
```bash
# Check if backend is running
curl https://ganga-scavenger-backend.onrender.com/api/telemetry

# Expected response:
{
  "state": "DISCONNECTED",
  "lat": 26.4499,
  "lon": 80.3319,
  ...
}
```

### Test Frontend
1. Open your Vercel URL
2. Check if dashboard loads
3. Verify WebSocket connection in browser console

---

## Important Notes

### ⚠️ Render Free Tier Limitations
- **Spins down after 15 minutes of inactivity**
- First request after spin-down takes ~30 seconds
- Solution: Use a cron job to ping every 10 minutes, or upgrade to paid plan

### 🔧 Keep Backend Alive (Optional)
Use a service like [cron-job.org](https://cron-job.org):
```
URL: https://ganga-scavenger-backend.onrender.com/api/telemetry
Interval: Every 10 minutes
```

### 🌐 CORS Configuration
Already configured in `server.js`:
```javascript
cors: {
    origin: "*", // Allows all origins
    methods: ["GET", "POST"]
}
```

For production, update to specific domain:
```javascript
cors: {
    origin: "https://your-vercel-app.vercel.app",
    methods: ["GET", "POST"]
}
```

---

## Troubleshooting

### Backend not starting?
- Check Render logs in dashboard
- Verify `package.json` has `"start": "node server.js"`
- Ensure `PORT` uses `process.env.PORT`

### WebSocket not connecting?
- Check CORS settings
- Verify frontend is using correct backend URL
- Check browser console for errors

### Frontend build failing?
- Run `npm run build` locally first
- Check for TypeScript/ESLint errors
- Verify all dependencies are in `package.json`

---

## Monitoring

### Render Dashboard
- View logs: `Logs` tab
- Check metrics: `Metrics` tab
- Monitor uptime: `Events` tab

### Vercel Dashboard
- View deployments: `Deployments` tab
- Check analytics: `Analytics` tab
- Monitor performance: `Speed Insights`

---

## Environment-Specific Configuration

### Development
```bash
# Backend
cd backend
npm run dev

# Frontend
cd ganga-web
npm run dev
```

### Production
- Backend: Auto-deployed via Render
- Frontend: Auto-deployed via Vercel
- Both update automatically on `git push`

---

## Next Steps

1. ✅ Deploy backend to Render
2. ✅ Update frontend API URL
3. ✅ Deploy frontend to Vercel
4. ✅ Test end-to-end functionality
5. 🔄 Set up monitoring/alerts
6. 📊 Add analytics (optional)

---

**Need help?** Check the logs or contact support!
