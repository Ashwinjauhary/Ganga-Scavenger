import React, { useState, useEffect, useRef } from 'react';
import { Camera, Cpu, Waves, Zap, TrendingUp, Code, Award, Gauge, Map, Radio, Battery, Droplets, Navigation, Target, Activity, AlertTriangle } from 'lucide-react';

export default function GangaScavengerAdvanced() {
  const [telemetry, setTelemetry] = useState({
    state: 'INITIALIZING',
    battery: 7.4,
    debris_count: 0,
    debris_collected: 0,
    turbidity: 0,
    quality: 100,
    lat: 26.4499,
    lon: 80.3319,
    heading: 0,
    distance: 0,
    velocity: 0,
    satellites: 0,
    fps: 0
  });

  const [connected, setConnected] = useState(false);
  const [videoStream, setVideoStream] = useState(null);
  const [logs, setLogs] = useState([
    { time: new Date().toLocaleTimeString(), type: 'info', message: 'System initialized' },
    { time: new Date().toLocaleTimeString(), type: 'info', message: 'Connecting to backend...' }
  ]);
  const mapRef = useRef(null);
  const wsRef = useRef(null);

  // Fetch telemetry from Backend
  useEffect(() => {
    const interval = setInterval(() => {
      fetch('http://localhost:3000/api/telemetry')
        .then(res => res.json())
        .then(data => {
          setConnected(true);
          setTelemetry(prev => ({
            ...prev,
            ...data
          }));
        })
        .catch(err => {
          setConnected(false);
        });
    }, 100);

    return () => clearInterval(interval);
  }, []);

  const sendCommand = (cmd) => {
    fetch(`http://localhost:3000/api/command?cmd=${cmd}`)
      .then(res => res.json())
      .then(data => console.log('Command sent:', data))
      .catch(err => console.error('Command failed:', err));
  };

  const stateColors = {
    'INITIALIZING': '#94a3b8',
    'MANUAL': '#3b82f6',
    'SEARCH': '#f59e0b',
    'TRACKING': '#10b981',
    'COLLECTING': '#8b5cf6',
    'RTH': '#6366f1',
    'EMERGENCY': '#ef4444'
  };

  const batteryPercent = ((telemetry.battery - 6.0) / 2.4) * 100;
  const qualityColor = telemetry.quality > 80 ? '#10b981' : telemetry.quality > 60 ? '#f59e0b' : '#ef4444';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-teal-50 font-['Inter']">

      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Waves className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-slate-800">
                  Ganga Scavenger
                </h1>
                <p className="text-sm text-slate-500">Autonomous River Cleaning System</p>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-slate-200">
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className={`text-sm font-medium ${connected ? 'text-green-700' : 'text-red-700'}`}>
                  {connected ? 'Connected' : 'Disconnected'}
                </span>
              </div>

              <div className="text-right">
                <div className="text-xs text-slate-500">Update Rate</div>
                <div className="text-lg font-semibold text-slate-700">{telemetry.fps.toFixed(1)} Hz</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard */}
      <main className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-12 gap-6">

          {/* Left Column - Metrics */}
          <div className="col-span-12 lg:col-span-3 space-y-4">

            {/* System State */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">System State</h3>
                <Activity className="w-5 h-5 text-slate-400" />
              </div>
              <div className="text-3xl font-semibold mb-2" style={{ color: stateColors[telemetry.state] }}>
                {telemetry.state}
              </div>
              <div className="flex gap-1 mt-4">
                {[...Array(20)].map((_, i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full ${i < (Date.now() % 20) ? 'bg-teal-400' : 'bg-slate-200'}`} />
                ))}
              </div>
            </div>

            {/* Battery */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">Battery</h3>
                <Battery className="w-5 h-5 text-slate-400" />
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <div className="text-4xl font-semibold text-slate-800">
                  {telemetry.battery.toFixed(2)}
                </div>
                <span className="text-lg text-slate-500">V</span>
              </div>

              <div className="relative h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${batteryPercent > 50 ? 'bg-gradient-to-r from-green-400 to-green-500' :
                      batteryPercent > 25 ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' :
                        'bg-gradient-to-r from-red-400 to-red-500'
                    }`}
                  style={{ width: `${Math.max(0, Math.min(100, batteryPercent))}%` }}
                />
              </div>
              <div className="flex justify-between mt-2 text-xs">
                <span className="text-slate-500">Capacity</span>
                <span className={batteryPercent > 30 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                  {batteryPercent.toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Debris Stats */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">Debris Detection</h3>
                <Target className="w-5 h-5 text-slate-400" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
                  <div className="text-xs text-slate-500 mb-1">Detected</div>
                  <div className="text-2xl font-semibold text-purple-600">{telemetry.debris_count}</div>
                </div>
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
                  <div className="text-xs text-slate-500 mb-1">Collected</div>
                  <div className="text-2xl font-semibold text-teal-600">{telemetry.debris_collected}</div>
                </div>
              </div>
              {telemetry.debris_count > 0 && (
                <div className="mt-3 px-3 py-2 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-700 text-center font-medium">
                  Target Locked: {telemetry.debris_count}
                </div>
              )}
            </div>

            {/* Water Quality */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">Water Quality</h3>
                <Droplets className="w-5 h-5 text-slate-400" />
              </div>
              <div className="flex items-end justify-between mb-3">
                <div className="text-4xl font-semibold" style={{ color: qualityColor }}>
                  {telemetry.quality.toFixed(0)}
                </div>
                <div className="text-sm text-slate-500 mb-1">WQI Score</div>
              </div>

              <div className="border-t border-slate-100 pt-3 mb-3" />

              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-600">Turbidity</span>
                <span className="text-slate-800 font-medium">{telemetry.turbidity.toFixed(1)} NTU</span>
              </div>

              <div className="mt-3 relative h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-400 to-teal-400" style={{ width: `${telemetry.quality}%` }} />
              </div>
            </div>
          </div>

          {/* Center Column - Video & Map */}
          <div className="col-span-12 lg:col-span-6 space-y-4">

            {/* Live Video Feed */}
            <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-200">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                <h3 className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <Camera className="w-4 h-4" />
                  Live Camera Feed
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-slate-600">Live</span>
                </div>
              </div>
              <div className="relative aspect-video bg-slate-900">
                {videoStream ? (
                  <img src={videoStream} alt="Live feed" className="w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <Camera className="w-16 h-16 mx-auto mb-4 text-slate-400" />
                      <p className="text-slate-500 text-sm">Initializing camera...</p>
                    </div>
                  </div>
                )}

                {/* Simple Detection Boxes */}
                {telemetry.debris_count > 0 && (
                  <div className="absolute inset-0 pointer-events-none">
                    {[...Array(telemetry.debris_count)].map((_, i) => (
                      <div key={i}
                        className="absolute border-2 border-green-400 rounded"
                        style={{
                          left: `${Math.random() * 60 + 20}%`,
                          top: `${Math.random() * 60 + 20}%`,
                          width: `${Math.random() * 80 + 40}px`,
                          height: `${Math.random() * 80 + 40}px`,
                        }}>
                        <div className="absolute -top-6 left-0 px-2 py-1 bg-green-500 text-white text-xs rounded">
                          Target {i + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Clean Info Overlay */}
                <div className="absolute bottom-4 left-4 right-4 flex justify-between">
                  <div className="bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 text-xs">
                    <div className="text-slate-600 flex items-center gap-2">
                      <Map className="w-3 h-3" />
                      {telemetry.lat.toFixed(6)}, {telemetry.lon.toFixed(6)}
                    </div>
                  </div>
                  <div className="bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 text-xs">
                    <div className="text-slate-600">
                      {telemetry.heading.toFixed(1)}° | {telemetry.velocity.toFixed(2)} m/s
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Map */}
            <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-200">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                <h3 className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <Map className="w-4 h-4" />
                  Navigation Map
                </h3>
                <div className="text-xs text-slate-600">
                  Distance: <span className="font-medium text-slate-800">{telemetry.distance.toFixed(1)}m</span>
                </div>
              </div>
              <div className="relative h-80 bg-slate-100">
                <div ref={mapRef} className="w-full h-full" />
                {/* Simulated Map */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="relative w-full h-full overflow-hidden">
                    {/* Simple Grid */}
                    <div className="absolute inset-0" style={{
                      backgroundImage: `
                        linear-gradient(rgba(148, 163, 184, 0.1) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(148, 163, 184, 0.1) 1px, transparent 1px)
                      `,
                      backgroundSize: '40px 40px'
                    }} />

                    {/* Boat position */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                      <div className="relative">
                        <Navigation className="w-8 h-8 text-blue-500"
                          style={{ transform: `rotate(${telemetry.heading}deg)` }} />
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-1 bg-blue-500 text-white text-xs rounded font-medium">
                          Ganga-1
                        </div>
                      </div>
                    </div>

                    {/* Waypoints */}
                    {[...Array(3)].map((_, i) => (
                      <div key={i}
                        className="absolute w-3 h-3 bg-teal-500 rounded-full"
                        style={{
                          left: `${30 + i * 20}%`,
                          top: `${30 + i * 10}%`,
                        }}>
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-slate-600">
                          WP{i + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Controls & Info */}
          <div className="col-span-12 lg:col-span-3 space-y-4">

            {/* Mission Control */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <Radio className="w-4 h-4" />
                  Controls
                </h3>
                <div className="px-2 py-1 bg-green-50 rounded text-xs text-green-700 font-medium">
                  Ready
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => sendCommand('AUTO')}
                  className={`w-full py-3 rounded-lg font-medium text-sm transition-all ${telemetry.state === 'AUTO'
                      ? 'bg-blue-500 text-white shadow-md'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Zap className="w-4 h-4" />
                    Auto Pilot
                  </div>
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => sendCommand('MANUAL')}
                    className={`py-3 rounded-lg font-medium text-sm transition-all ${telemetry.state === 'MANUAL'
                        ? 'bg-indigo-500 text-white shadow-md'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                  >
                    Manual
                  </button>
                  <button
                    onClick={() => sendCommand('RTH')}
                    className={`py-3 rounded-lg font-medium text-sm transition-all ${telemetry.state === 'RTH'
                        ? 'bg-amber-500 text-white shadow-md'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                  >
                    Return
                  </button>
                </div>

                <button
                  onClick={() => sendCommand('STOP')}
                  className="w-full py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg font-medium text-sm hover:bg-red-100 transition-all"
                >
                  <div className="flex items-center justify-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    Emergency Stop
                  </div>
                </button>
              </div>
            </div>

            {/* System Logs */}
            <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
                <h3 className="text-sm font-medium text-slate-700">System Logs</h3>
              </div>
              <div className="p-4 font-mono text-xs h-48 overflow-y-auto space-y-2 bg-slate-50">
                <div className="text-slate-500 border-b border-slate-200 pb-2 mb-2">
                  {new Date().toLocaleTimeString()}
                </div>
                {logs.map((log, i) => (
                  <div key={i} className="flex gap-2">
                    <span className="text-slate-400">[{log.time}]</span>
                    <span className={
                      log.type === 'error' ? 'text-red-600' :
                        log.type === 'warn' ? 'text-amber-600' :
                          'text-slate-600'
                    }>
                      {log.message}
                    </span>
                  </div>
                ))}
                <div className="animate-pulse text-blue-500">_</div>
              </div>
            </div>

            {/* Mission Stats */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h3 className="text-sm font-medium text-slate-700 mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Mission Stats
              </h3>

              <div className="space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Uptime</span>
                  <span className="text-sm font-medium text-slate-800">02:34:17</span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Distance</span>
                  <span className="text-sm font-medium text-slate-800">1.47 km</span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Area Covered</span>
                  <span className="text-sm font-medium text-slate-800">0.82 km²</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Efficiency</span>
                  <span className="text-sm font-medium text-green-600">94.3%</span>
                </div>
              </div>
            </div>

            {/* System Alerts */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h3 className="text-sm font-medium text-slate-700 mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4" />
                System Status
              </h3>

              <div className="space-y-2">
                <div className="px-3 py-2 bg-green-50 border border-green-200 rounded-lg text-xs text-green-700 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                  All Systems Normal
                </div>
                <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Battery: 75%
                </div>
                <div className="px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-700 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  GPS Signal Strong
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Stats */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Velocity', value: `${telemetry.velocity.toFixed(2)} m/s`, icon: Navigation, color: 'text-blue-600' },
            { label: 'Heading', value: `${telemetry.heading.toFixed(1)}°`, icon: Navigation, color: 'text-indigo-600' },
            { label: 'Altitude', value: '112.5 m', icon: TrendingUp, color: 'text-purple-600' },
            { label: 'Temperature', value: '28.4°C', icon: Gauge, color: 'text-orange-600' },
            { label: 'Humidity', value: '67%', icon: Droplets, color: 'text-cyan-600' },
            { label: 'Wind Speed', value: '2.1 m/s', icon: Waves, color: 'text-teal-600' }
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 text-center">
              <stat.icon className={`w-5 h-5 mx-auto mb-2 ${stat.color}`} />
              <div className="text-xs text-slate-500 mb-1">{stat.label}</div>
              <div className={`text-lg font-semibold ${stat.color}`}>{stat.value}</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
