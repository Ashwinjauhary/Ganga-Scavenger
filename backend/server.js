const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const cors = require('cors');
const bodyParser = require('body-parser');

// Configuration
const PORT = process.env.PORT || 3000;
const SIMULATION_MODE = true; // Set to true to accept data from Python script

// Setup Express
const app = express();
app.use(cors());
app.use(express.json()); // Built-in middleware

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow React app to connect
        methods: ["GET", "POST"]
    }
});

// State Store
let boatState = {
    // defaults
    state: "DISCONNECTED",
    lat: 26.4499,
    lon: 80.3319,
    heading: 0,
    velocity: 0,
    battery: 0,
    debris_count: 0,
    debris_collected: 0,
    mode: "MANUAL",
    last_update: 0
};

// ================= API ENDPOINTS =================

// 1. Telemetry ingest from ESP32 (Hardware) or Python (Sim)
app.post('/api/telemetry', (req, res) => {
    const data = req.body;
    console.log("Received Data:", data);

    // Update state
    boatState = { ...boatState, ...data, last_update: Date.now(), state: "CONNECTED" };

    // Broadcast to frontend immediately
    io.emit('telemetry', boatState);

    // Log occasionally
    // console.log(`[Telemetry] Lat: ${data.lat}, Lon: ${data.lon}, Bat: ${data.battery}`);

    res.json({ status: "ok" });
});

// 1b. Telemetry retrieval (Frontend polling or debug)
app.get('/api/telemetry', (req, res) => {
    res.json(boatState);
});

// 2. Command endpoint (Frontend -> Server -> Boat)
let lastCommand = null;

app.get('/api/command', (req, res) => {
    const cmd = req.query.cmd;
    console.log(`[Command] Received: ${cmd}`);

    // Broadcast command to Frontend (for UI sync)
    io.emit('command', cmd);

    // Store for Boat Polling
    lastCommand = cmd;

    res.json({ status: "sent", cmd: cmd });
});

// 3. Boat Command Polling (Boat -> Server)
app.get('/api/boat/poll', (req, res) => {
    if (lastCommand) {
        res.json({ command: lastCommand });
        lastCommand = null; // Clear after reading
    } else {
        res.json({ command: "NONE" });
    }
});

// ================= SOCKET.IO =================
io.on('connection', (socket) => {
    console.log('a user connected');

    // Send initial state
    socket.emit('telemetry', boatState);

    socket.on('disconnect', () => {
        console.log('user disconnected');
    });
});

// ================= START SERVER =================
server.listen(PORT, () => {
    console.log(`
    🚀 Ganga Scavenger Backend Running!
    -----------------------------------
    - Port: ${PORT}
    - API: http://localhost:${PORT}/api/telemetry
    - Socket: Enabled
    `);
});
