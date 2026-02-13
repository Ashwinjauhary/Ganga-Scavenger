# Ganga Scavenger 🌊

An autonomous river cleaning system with real-time monitoring dashboard.

## Features

- 🚤 Real-time telemetry monitoring
- 📹 Live camera feed
- 🗺️ GPS navigation and mapping
- 🎯 AI-powered debris detection
- 📊 Water quality analysis
- 🔋 Battery and system health monitoring

## Tech Stack

**Frontend:**
- React + Vite
- TailwindCSS
- Lucide Icons

**Backend:**
- Node.js + Express
- WebSocket for real-time data

**Hardware:**
- ESP32 microcontroller
- GPS module
- Camera module
- Water quality sensors

## Deployment

### Vercel (Frontend)

```bash
npm install
npm run build
```

Deploy to Vercel:
```bash
vercel --prod
```

### Local Development

```bash
# Frontend
cd ganga-web
npm install
npm run dev

# Backend
cd backend
npm install
node server.js
```

## Environment Variables

Create `.env` file in backend:
```
PORT=3000
```

## License

MIT
