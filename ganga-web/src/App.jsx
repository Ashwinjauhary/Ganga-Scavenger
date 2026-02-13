import React, { useState, useEffect, useRef } from 'react';
import { Camera, Cpu, Waves, Zap, TrendingUp, Code, Award, Gauge, Map, Radio, Battery, Droplets, Navigation, Target, Activity, AlertTriangle, Sparkles, Wind, Thermometer } from 'lucide-react';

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
    <div className="min-h-screen animated-gradient font-['Inter'] relative overflow-hidden">

      {/* Animated Background Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-white/20 rounded-full blur-sm"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animation: `float ${3 + Math.random() * 4}s ease-in-out infinite`,
              animationDelay: `${Math.random() * 2}s`
            }}
          />
        ))}
      </div>

      {/* Header */}
      <header className="glass sticky top-0 z-50 border-b border-white/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg glow float flex-shrink-0">
                <Waves className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                <div className="absolute -top-1 -right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-green-400 rounded-full border-2 border-white status-online" />
              </div>
              <div className="overflow-hidden">
                <h1 className="text-xl sm:text-3xl font-bold gradient-text truncate" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  Ganga Scavenger
                </h1>
                <p className="text-xs sm:text-sm text-slate-700 font-bold truncate">Autonomous River Cleaning</p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 w-full sm:w-auto mt-2 sm:mt-0">
              <div className="glass px-3 sm:px-5 py-2 sm:py-3 rounded-xl border border-white/50 card-hover shadow-md flex-1 sm:flex-none">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full ${connected ? 'bg-green-500 glow-green' : 'bg-red-500 glow-red'} ${connected ? 'pulse-glow' : ''} flex-shrink-0`} />
                  <span className={`text-[10px] sm:text-sm font-bold truncate ${connected ? 'text-green-700' : 'text-red-700'}`}>
                    {connected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
              </div>

              <div className="text-right flex-shrink-0">
                <div className="text-[10px] sm:text-xs text-slate-700 font-bold uppercase tracking-wider">Update</div>
                <div className="text-xl sm:text-3xl font-black text-slate-900">{telemetry.fps.toFixed(1)} <span className="text-[10px] sm:text-sm text-slate-600">Hz</span></div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6">

          {/* Left Column - Metrics */}
          <div className="col-span-12 lg:col-span-3 space-y-5">

            {/* System State */}
            <div className="premium-card rounded-2xl p-6 card-hover fade-in-up stagger-1">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">System State</h3>
                <Activity className="w-5 h-5 text-slate-500" />
              </div>
              <div className="text-4xl font-bold mb-3" style={{ color: stateColors[telemetry.state], fontFamily: "'Space Grotesk', sans-serif" }}>
                {telemetry.state}
              </div>
              <div className="flex gap-1 mt-5">
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i < (Date.now() % 20) ? 'bg-gradient-to-r from-cyan-400 to-blue-500' : 'bg-slate-200'}`}
                  />
                ))}
              </div>
            </div>

            {/* Battery */}
            <div className="premium-card rounded-2xl p-6 card-hover fade-in-up stagger-2">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Battery</h3>
                <Battery className="w-5 h-5 text-slate-500" />
              </div>
              <div className="flex items-baseline gap-2 mb-4">
                <div className="text-5xl font-bold text-slate-800" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  {telemetry.battery.toFixed(2)}
                </div>
                <span className="text-2xl text-slate-500 font-semibold">V</span>
              </div>

              <div className="relative h-4 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                <div
                  className={`h-full rounded-full transition-all duration-700 fill-bar ${batteryPercent > 50 ? 'bg-gradient-to-r from-green-400 to-green-500 glow-green' :
                    batteryPercent > 25 ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' :
                      'bg-gradient-to-r from-red-400 to-red-500 glow-red'
                    }`}
                  style={{ width: `${Math.max(0, Math.min(100, batteryPercent))}%` }}
                />
              </div>
              <div className="flex justify-between mt-3 text-xs">
                <span className="text-slate-600 font-medium">Capacity</span>
                <span className={`font-bold ${batteryPercent > 30 ? 'text-green-600' : 'text-red-600'}`}>
                  {batteryPercent.toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Debris Stats */}
            <div className="premium-card rounded-2xl p-6 card-hover fade-in-up stagger-3">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Debris Detection</h3>
                <Target className="w-5 h-5 text-slate-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-5 border border-purple-200 card-hover">
                  <div className="text-xs text-purple-600 mb-2 font-semibold uppercase">Detected</div>
                  <div className="text-3xl font-bold text-purple-700" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{telemetry.debris_count}</div>
                </div>
                <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl p-5 border border-teal-200 card-hover">
                  <div className="text-xs text-teal-600 mb-2 font-semibold uppercase">Collected</div>
                  <div className="text-3xl font-bold text-teal-700" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{telemetry.debris_collected}</div>
                </div>
              </div>
              {telemetry.debris_count > 0 && (
                <div className="mt-4 px-4 py-3 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl text-xs text-white text-center font-bold shadow-lg glow">
                  🎯 Target Locked: {telemetry.debris_count}
                </div>
              )}
            </div>

            {/* Water Quality */}
            <div className="premium-card rounded-2xl p-6 card-hover fade-in-up stagger-4">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Water Quality</h3>
                <Droplets className="w-5 h-5 text-slate-500" />
              </div>
              <div className="flex items-end justify-between mb-4">
                <div className="text-5xl font-bold" style={{ color: qualityColor, fontFamily: "'Space Grotesk', sans-serif" }}>
                  {telemetry.quality.toFixed(0)}
                </div>
                <div className="text-sm text-slate-600 mb-2 font-semibold">WQI Score</div>
              </div>

              <div className="border-t border-slate-200 pt-4 mb-4" />

              <div className="flex justify-between items-center text-sm mb-4">
                <span className="text-slate-700 font-medium">Turbidity</span>
                <span className="text-slate-900 font-bold">{telemetry.turbidity.toFixed(1)} NTU</span>
              </div>

              <div className="relative h-3 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                <div
                  className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400 rounded-full fill-bar"
                  style={{ width: `${telemetry.quality}%` }}
                />
              </div>
            </div>
          </div>

          {/* Center Column - Video & Map */}
          <div className="col-span-12 lg:col-span-6 space-y-6">

            {/* Live Video Feed */}
            <div className="premium-card rounded-2xl overflow-hidden shadow-xl fade-in-up stagger-2">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                  <Camera className="w-5 h-5" />
                  Live Camera Feed
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse glow-red" />
                  <span className="text-red-600 font-bold uppercase">Live</span>
                </div>
              </div>
              <div className="relative aspect-video sm:aspect-video min-h-[280px] sm:min-h-0 bg-gradient-to-br from-slate-900 to-slate-800">
                {videoStream ? (
                  <img src={videoStream} alt="Live feed" className="w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center pb-16 sm:pb-0">
                    <div className="text-center">
                      <Camera className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 text-slate-500 float" />
                      <p className="text-slate-400 text-xs sm:text-sm font-medium">Initializing camera...</p>
                      <div className="mt-4 flex justify-center gap-2">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-cyan-400 rounded-full animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Detection Boxes */}
                {telemetry.debris_count > 0 && (
                  <div className="absolute inset-0 pointer-events-none">
                    {[...Array(telemetry.debris_count)].map((_, i) => (
                      <div key={i}
                        className="absolute border-3 border-green-400 rounded-lg neon-border"
                        style={{
                          left: `${Math.random() * 60 + 20}%`,
                          top: `${Math.random() * 60 + 20}%`,
                          width: `${Math.random() * 80 + 60}px`,
                          height: `${Math.random() * 80 + 60}px`,
                        }}>
                        <div className="absolute -top-8 left-0 px-3 py-1 bg-green-500 text-white text-xs rounded-lg font-bold shadow-lg glow-green">
                          🎯 Target {i + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Info Overlay */}
                <div className="absolute bottom-3 left-3 right-3 flex flex-col sm:flex-row justify-between gap-2 sm:gap-3">
                  <div className="glass-dark rounded-lg px-3 py-2 sm:px-4 sm:py-3 text-[10px] sm:text-xs">
                    <div className="text-white/90 flex items-center gap-2 font-bold">
                      <Map className="w-3 h-3 sm:w-4 sm:h-4 text-cyan-400" />
                      <span className="truncate">{telemetry.lat.toFixed(6)}, {telemetry.lon.toFixed(6)}</span>
                    </div>
                  </div>
                  <div className="glass-dark rounded-lg px-3 py-2 sm:px-4 sm:py-3 text-[10px] sm:text-xs">
                    <div className="text-white/90 font-bold flex items-center justify-center gap-2">
                      <Navigation className="w-3 h-3 sm:w-4 sm:h-4 text-blue-400" />
                      <span>{telemetry.heading.toFixed(1)}°</span>
                      <span className="text-white/40">|</span>
                      <span>{telemetry.velocity.toFixed(2)} m/s</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Map */}
            <div className="premium-card rounded-2xl overflow-hidden shadow-xl fade-in-up stagger-3">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                  <Map className="w-5 h-5" />
                  Navigation Map
                </h3>
                <div className="text-xs text-slate-700">
                  Distance: <span className="font-bold text-blue-600">{telemetry.distance.toFixed(1)}m</span>
                </div>
              </div>
              <div className="relative h-96 bg-gradient-to-br from-slate-100 to-slate-200">
                <div ref={mapRef} className="w-full h-full" />
                {/* Simulated Map */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="relative w-full h-full overflow-hidden">
                    {/* Grid */}
                    <div className="absolute inset-0" style={{
                      backgroundImage: `
                        linear-gradient(rgba(59, 130, 246, 0.15) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(59, 130, 246, 0.15) 1px, transparent 1px)
                      `,
                      backgroundSize: '40px 40px'
                    }} />

                    {/* Boat position */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                      <div className="relative">
                        <div className="absolute inset-0 bg-blue-400 rounded-full blur-xl opacity-50 animate-pulse" />
                        <Navigation className="relative w-10 h-10 text-blue-600 drop-shadow-lg"
                          style={{ transform: `rotate(${telemetry.heading}deg)` }} />
                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs rounded-lg font-bold shadow-lg glow">
                          🚤 Ganga-1
                        </div>
                      </div>
                    </div>

                    {/* Waypoints */}
                    {[...Array(3)].map((_, i) => (
                      <div key={i}
                        className="absolute w-4 h-4 bg-teal-500 rounded-full shadow-lg glow-green pulse-glow"
                        style={{
                          left: `${30 + i * 20}%`,
                          top: `${30 + i * 10}%`,
                        }}>
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-slate-700 font-bold">
                          📍 WP{i + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Controls & Info */}
          <div className="col-span-12 lg:col-span-3 space-y-5">

            {/* Mission Control */}
            <div className="premium-card rounded-2xl p-6 shadow-xl fade-in-up stagger-1">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                  <Radio className="w-5 h-5" />
                  Controls
                </h3>
                <div className="px-3 py-1.5 bg-green-100 rounded-lg text-xs text-green-700 font-bold border border-green-300">
                  ✓ Ready
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => sendCommand('AUTO')}
                  className={`w-full py-4 rounded-xl font-bold text-sm transition-all btn-ripple shadow-lg ${telemetry.state === 'AUTO'
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white glow'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:shadow-md'
                    }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Zap className="w-5 h-5" />
                    Auto Pilot
                  </div>
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => sendCommand('MANUAL')}
                    className={`py-4 rounded-xl font-bold text-sm transition-all btn-ripple shadow-lg ${telemetry.state === 'MANUAL'
                      ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white glow'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:shadow-md'
                      }`}
                  >
                    Manual
                  </button>
                  <button
                    onClick={() => sendCommand('RTH')}
                    className={`py-4 rounded-xl font-bold text-sm transition-all btn-ripple shadow-lg ${telemetry.state === 'RTH'
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white glow'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:shadow-md'
                      }`}
                  >
                    Return
                  </button>
                </div>

                <button
                  onClick={() => sendCommand('STOP')}
                  className="w-full py-4 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-bold text-sm hover:from-red-600 hover:to-red-700 transition-all shadow-lg glow-red btn-ripple"
                >
                  <div className="flex items-center justify-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Emergency Stop
                  </div>
                </button>
              </div>
            </div>

            {/* System Logs */}
            <div className="premium-card rounded-2xl overflow-hidden shadow-xl fade-in-up stagger-2">
              <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">System Logs</h3>
              </div>
              <div className="p-4 font-mono text-xs h-56 overflow-y-auto space-y-2 bg-gradient-to-br from-slate-50 to-slate-100">
                <div className="text-slate-600 border-b border-slate-300 pb-2 mb-2 font-bold">
                  {new Date().toLocaleTimeString()}
                </div>
                {logs.map((log, i) => (
                  <div key={i} className="flex gap-2">
                    <span className="text-slate-500 font-semibold">[{log.time}]</span>
                    <span className={
                      log.type === 'error' ? 'text-red-600 font-bold' :
                        log.type === 'warn' ? 'text-amber-600 font-bold' :
                          'text-slate-700'
                    }>
                      {log.message}
                    </span>
                  </div>
                ))}
                <div className="animate-pulse text-blue-500 font-bold">▊</div>
              </div>
            </div>

            {/* Mission Stats */}
            <div className="premium-card rounded-2xl p-6 shadow-xl fade-in-up stagger-3">
              <h3 className="text-sm font-bold text-slate-800 mb-5 flex items-center gap-2 uppercase tracking-wide">
                <TrendingUp className="w-5 h-5" />
                Mission Stats
              </h3>

              <div className="space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200">
                  <span className="text-sm text-slate-700 font-medium">Uptime</span>
                  <span className="text-sm font-bold text-slate-900">02:34:17</span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-slate-200">
                  <span className="text-sm text-slate-700 font-medium">Distance</span>
                  <span className="text-sm font-bold text-slate-900">1.47 km</span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-slate-200">
                  <span className="text-sm text-slate-700 font-medium">Area Covered</span>
                  <span className="text-sm font-bold text-slate-900">0.82 km²</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-700 font-medium">Efficiency</span>
                  <span className="text-sm font-bold text-green-600">94.3%</span>
                </div>
              </div>
            </div>

            {/* System Alerts */}
            <div className="premium-card rounded-2xl p-6 shadow-xl fade-in-up stagger-4">
              <h3 className="text-sm font-bold text-slate-800 mb-5 flex items-center gap-2 uppercase tracking-wide">
                <Activity className="w-5 h-5" />
                System Status
              </h3>

              <div className="space-y-3">
                <div className="px-4 py-3 bg-green-50 border border-green-300 rounded-xl text-xs text-green-700 flex items-center gap-2 font-bold">
                  <div className="w-2 h-2 rounded-full bg-green-500 pulse-glow" />
                  All Systems Normal
                </div>
                <div className="px-4 py-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-700 flex items-center gap-2 font-bold">
                  <div className="w-2 h-2 rounded-full bg-amber-500" />
                  Battery: {batteryPercent.toFixed(0)}%
                </div>
                <div className="px-4 py-3 bg-blue-50 border border-blue-300 rounded-xl text-xs text-blue-700 flex items-center gap-2 font-bold">
                  <div className="w-2 h-2 rounded-full bg-blue-500 pulse-glow" />
                  GPS Signal Strong
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Stats */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
          {[
            { label: 'Velocity', value: `${telemetry.velocity.toFixed(2)} m/s`, icon: Navigation, color: 'from-blue-500 to-blue-600' },
            { label: 'Heading', value: `${telemetry.heading.toFixed(1)}°`, icon: Navigation, color: 'from-indigo-500 to-indigo-600' },
            { label: 'Altitude', value: '112.5 m', icon: TrendingUp, color: 'from-purple-500 to-purple-600' },
            { label: 'Temperature', value: '28.4°C', icon: Thermometer, color: 'from-orange-500 to-orange-600' },
            { label: 'Humidity', value: '67%', icon: Droplets, color: 'from-cyan-500 to-cyan-600' },
            { label: 'Wind Speed', value: '2.1 m/s', icon: Wind, color: 'from-teal-500 to-teal-600' }
          ].map((stat, i) => (
            <div key={i} className={`premium-card rounded-2xl p-5 text-center card-hover shadow-lg fade-in-up stagger-${i + 1}`}>
              <div className={`w-12 h-12 mx-auto mb-3 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center shadow-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <div className="text-xs text-slate-600 mb-2 font-semibold uppercase tracking-wide">{stat.label}</div>
              <div className="text-lg font-bold text-slate-900" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{stat.value}</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
