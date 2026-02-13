import React, { useState, useEffect, useRef } from 'react';
import { Camera, Cpu, Waves, Zap, TrendingUp, Code, Award, Gauge, Map, Radio, Battery, Droplets, Navigation, Target, Activity } from 'lucide-react';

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
  const mapRef = useRef(null);
  const wsRef = useRef(null);

  // Simulate live telemetry updates (replace with real WebSocket in production)
  useEffect(() => {
    const interval = setInterval(() => {
      setTelemetry(prev => ({
        ...prev,
        state: ['SEARCH', 'TRACKING', 'COLLECTING'][Math.floor(Math.random() * 3)],
        battery: Math.max(6.5, prev.battery - 0.001),
        debris_count: Math.floor(Math.random() * 8),
        debris_collected: prev.debris_collected + (Math.random() > 0.95 ? 1 : 0),
        turbidity: Math.random() * 150 + 200,
        quality: Math.random() * 30 + 70,
        heading: (prev.heading + Math.random() * 10 - 5) % 360,
        distance: Math.random() * 50 + 10,
        velocity: Math.random() * 0.3 + 0.2,
        satellites: Math.floor(Math.random() * 3) + 8,
        fps: Math.random() * 2 + 4
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // WebSocket connection for live video
  useEffect(() => {
    // Uncomment for real implementation:
    // wsRef.current = new WebSocket('ws://ganga-scavenger.local:81');
    // wsRef.current.onmessage = (event) => {
    //   setVideoStream(URL.createObjectURL(event.data));
    // };
    // return () => wsRef.current?.close();
  }, []);

  const sendCommand = (cmd) => {
    fetch(`/api/command?cmd=${cmd}`)
      .catch(err => console.error('Command failed:', err));
  };

  const stateColors = {
    'INITIALIZING': '#888',
    'MANUAL': '#00d4ff',
    'SEARCH': '#ffaa00',
    'TRACKING': '#00ff88',
    'COLLECTING': '#ff0099',
    'RTH': '#9d4edd',
    'EMERGENCY': '#ff3366'
  };

  const batteryPercent = ((telemetry.battery - 6.0) / 2.4) * 100;
  const qualityColor = telemetry.quality > 80 ? '#00ff88' : telemetry.quality > 60 ? '#ffaa00' : '#ff3366';

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Animated Grid Background */}
      <div className="fixed inset-0 opacity-10 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(rgba(0, 255, 136, 0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 255, 136, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          animation: 'gridScroll 20s linear infinite'
        }} />
      </div>

      {/* Header */}
      <header className="relative border-b border-cyan-900/30 backdrop-blur-xl bg-slate-950/80">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-black bg-gradient-to-r from-cyan-400 to-green-400 bg-clip-text text-transparent">
                GANGA-SCAVENGER v3.0
              </h1>
              <p className="text-sm text-slate-500 mt-1">IIT Kanpur Autonomous Water Cleanup System</p>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
                <span className="text-sm">{connected ? 'Connected' : 'Offline'}</span>
              </div>

              <div className="px-4 py-2 rounded-lg bg-slate-900 border border-cyan-500/30">
                <div className="text-xs text-slate-400">SYSTEM FPS</div>
                <div className="text-xl font-bold text-cyan-400">{telemetry.fps.toFixed(1)}</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard */}
      <main className="max-w-[1800px] mx-auto px-6 py-6">
        <div className="grid grid-cols-12 gap-6">

          {/* Left Column - Critical Metrics */}
          <div className="col-span-12 lg:col-span-3 space-y-6">

            {/* System State */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl p-6 backdrop-blur-xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm text-slate-400 uppercase tracking-wider">System State</h3>
                  <Activity className="w-5 h-5 text-cyan-400" />
                </div>
                <div className="text-4xl font-black mb-2" style={{ color: stateColors[telemetry.state] || '#888' }}>
                  {telemetry.state}
                </div>
                <div className="flex gap-2 mt-4">
                  <div className="h-1 flex-1 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-500 to-green-400 animate-pulse"
                      style={{ width: `${Math.random() * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Battery */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 to-yellow-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl p-6 backdrop-blur-xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm text-slate-400 uppercase tracking-wider">Battery</h3>
                  <Battery className="w-5 h-5 text-green-400" />
                </div>
                <div className="text-5xl font-black text-green-400 mb-2">
                  {telemetry.battery.toFixed(2)}
                  <span className="text-xl text-slate-500 ml-2">V</span>
                </div>
                <div className="relative h-3 bg-slate-800 rounded-full overflow-hidden">
                  <div className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${batteryPercent > 50 ? 'bg-gradient-to-r from-green-400 to-green-600' :
                      batteryPercent > 25 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' :
                        'bg-gradient-to-r from-red-400 to-red-600'
                    }`} style={{ width: `${Math.max(0, Math.min(100, batteryPercent))}%` }} />
                </div>
                <div className="text-sm text-slate-500 mt-2">{batteryPercent.toFixed(0)}% Remaining</div>
              </div>
            </div>

            {/* Debris Stats */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl p-6 backdrop-blur-xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm text-slate-400 uppercase tracking-wider">Debris</h3>
                  <Target className="w-5 h-5 text-purple-400" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-slate-500 mb-1">Detected</div>
                    <div className="text-3xl font-bold text-purple-400">{telemetry.debris_count}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">Collected</div>
                    <div className="text-3xl font-bold text-pink-400">{telemetry.debris_collected}</div>
                  </div>
                </div>
                {telemetry.debris_count > 0 && (
                  <div className="mt-4 px-3 py-2 bg-purple-500/20 rounded-lg text-xs text-purple-300 text-center animate-pulse">
                    🎯 Tracking {telemetry.debris_count} target{telemetry.debris_count > 1 ? 's' : ''}
                  </div>
                )}
              </div>
            </div>

            {/* Water Quality */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl p-6 backdrop-blur-xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm text-slate-400 uppercase tracking-wider">Water Quality</h3>
                  <Droplets className="w-5 h-5 text-blue-400" />
                </div>
                <div className="text-5xl font-black mb-2" style={{ color: qualityColor }}>
                  {telemetry.quality.toFixed(0)}
                  <span className="text-2xl text-slate-500 ml-2">/100</span>
                </div>
                <div className="text-sm text-slate-500 mb-3">Turbidity: {telemetry.turbidity.toFixed(1)} NTU</div>
                <div className="relative h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${telemetry.quality}%`,
                      background: `linear-gradient(90deg, ${qualityColor}, ${qualityColor}80)`
                    }} />
                </div>
              </div>
            </div>
          </div>

          {/* Center Column - Video Feed & Map */}
          <div className="col-span-12 lg:col-span-6 space-y-6">

            {/* Live Video Feed */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl overflow-hidden backdrop-blur-xl">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
                  <h3 className="text-lg font-bold text-cyan-400">📹 Live Camera Feed</h3>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs text-slate-400">STREAMING</span>
                  </div>
                </div>
                <div className="relative aspect-video bg-slate-950">
                  {videoStream ? (
                    <img src={videoStream} alt="Live feed" className="w-full h-full object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <Camera className="w-16 h-16 mx-auto mb-4 text-slate-700 animate-pulse" />
                        <p className="text-slate-600">Camera feed initializing...</p>
                      </div>
                    </div>
                  )}

                  {/* Detection Overlays */}
                  {telemetry.debris_count > 0 && (
                    <div className="absolute inset-0 pointer-events-none">
                      {[...Array(telemetry.debris_count)].map((_, i) => (
                        <div key={i}
                          className="absolute border-2 border-green-400 rounded-lg"
                          style={{
                            left: `${Math.random() * 60 + 20}%`,
                            top: `${Math.random() * 60 + 20}%`,
                            width: `${Math.random() * 100 + 80}px`,
                            height: `${Math.random() * 100 + 80}px`,
                            boxShadow: '0 0 20px rgba(0, 255, 136, 0.5)'
                          }}>
                          <div className="absolute -top-6 left-0 px-2 py-1 bg-green-400 text-black text-xs rounded font-bold">
                            BOTTLE {(Math.random() * 100).toFixed(0)}%
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* HUD Overlay */}
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 text-xs font-mono">
                      <div className="text-cyan-400">GPS: {telemetry.lat.toFixed(6)}, {telemetry.lon.toFixed(6)}</div>
                      <div className="text-green-400">HDG: {telemetry.heading.toFixed(1)}° | SPD: {telemetry.velocity.toFixed(2)} m/s</div>
                    </div>

                    <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 text-xs font-mono">
                      <div className="text-yellow-400">SAT: {telemetry.satellites}/12</div>
                      <div className="text-purple-400">FPS: {telemetry.fps.toFixed(1)}</div>
                    </div>

                    {/* Crosshair */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                      <div className="w-8 h-8 border border-cyan-400 rounded-full opacity-30" />
                      <div className="absolute top-1/2 left-0 w-full h-px bg-cyan-400/30" />
                      <div className="absolute top-0 left-1/2 h-full w-px bg-cyan-400/30" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Map */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 to-blue-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl overflow-hidden backdrop-blur-xl">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
                  <h3 className="text-lg font-bold text-green-400">🗺️ Navigation Map</h3>
                  <div className="text-xs text-slate-400">
                    Distance to waypoint: <span className="text-green-400 font-bold">{telemetry.distance.toFixed(1)}m</span>
                  </div>
                </div>
                <div className="relative h-80 bg-slate-950">
                  <div ref={mapRef} className="w-full h-full" />
                  {/* Simulated Map */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-full h-full">
                      {/* Grid */}
                      <div className="absolute inset-0" style={{
                        backgroundImage: `
                          linear-gradient(rgba(0, 255, 136, 0.1) 1px, transparent 1px),
                          linear-gradient(90deg, rgba(0, 255, 136, 0.1) 1px, transparent 1px)
                        `,
                        backgroundSize: '40px 40px'
                      }} />

                      {/* Boat position */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <div className="relative">
                          <Navigation className="w-8 h-8 text-cyan-400"
                            style={{ transform: `rotate(${telemetry.heading}deg)` }} />
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-1 bg-cyan-500 text-black text-xs rounded font-bold">
                            GANGA-1
                          </div>
                        </div>
                      </div>

                      {/* Waypoints */}
                      {[...Array(3)].map((_, i) => (
                        <div key={i}
                          className="absolute w-3 h-3 bg-yellow-400 rounded-full animate-pulse"
                          style={{
                            left: `${30 + i * 20}%`,
                            top: `${30 + i * 10}%`,
                            boxShadow: '0 0 20px rgba(255, 200, 0, 0.8)'
                          }}>
                          <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-yellow-400">
                            WP{i + 1}
                          </div>
                        </div>
                      ))}

                      {/* Path line */}
                      <svg className="absolute inset-0 pointer-events-none">
                        <polyline
                          points="50%,50% 30%,30% 50%,40% 70%,50%"
                          fill="none"
                          stroke="rgba(0, 255, 136, 0.5)"
                          strokeWidth="2"
                          strokeDasharray="5,5"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Controls & System Info */}
          <div className="col-span-12 lg:col-span-3 space-y-6">

            {/* Control Panel */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-pink-500/20 to-orange-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl p-6 backdrop-blur-xl">
                <h3 className="text-lg font-bold text-orange-400 mb-4">🎮 Control Panel</h3>

                <div className="space-y-3">
                  <button onClick={() => sendCommand('auto')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-green-500 to-green-600 rounded-lg font-bold
                                   hover:from-green-400 hover:to-green-500 transition-all duration-300 hover:scale-105
                                   hover:shadow-[0_0_30px_rgba(0,255,136,0.5)]">
                    🤖 AUTO MODE
                  </button>

                  <button onClick={() => sendCommand('manual')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-lg font-bold
                                   hover:from-cyan-400 hover:to-blue-500 transition-all duration-300 hover:scale-105
                                   hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]">
                    🎮 MANUAL
                  </button>

                  <button onClick={() => sendCommand('home')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg font-bold
                                   hover:from-purple-400 hover:to-purple-500 transition-all duration-300 hover:scale-105
                                   hover:shadow-[0_0_30px_rgba(157,78,221,0.5)]">
                    🏠 RETURN HOME
                  </button>

                  <button onClick={() => sendCommand('stop')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 rounded-lg font-bold
                                   hover:from-red-400 hover:to-red-500 transition-all duration-300 hover:scale-105
                                   hover:shadow-[0_0_30px_rgba(255,51,102,0.5)]">
                    ⛔ EMERGENCY STOP
                  </button>
                </div>
              </div>
            </div>

            {/* System Performance */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/20 to-red-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl p-6 backdrop-blur-xl">
                <h3 className="text-lg font-bold text-yellow-400 mb-4">📊 Performance</h3>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-slate-400">CPU Usage</span>
                      <span className="text-yellow-400 font-bold">67%</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-yellow-400 to-red-500" style={{ width: '67%' }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-slate-400">Memory</span>
                      <span className="text-green-400 font-bold">45%</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-green-400 to-green-600" style={{ width: '45%' }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-slate-400">Network</span>
                      <span className="text-cyan-400 font-bold">82%</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-cyan-400 to-blue-600" style={{ width: '82%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mission Stats */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl p-6 backdrop-blur-xl">
                <h3 className="text-lg font-bold text-indigo-400 mb-4">📈 Mission Stats</h3>

                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 text-sm">Uptime</span>
                    <span className="text-white font-bold">02:34:17</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 text-sm">Distance Traveled</span>
                    <span className="text-white font-bold">1.47 km</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 text-sm">Area Covered</span>
                    <span className="text-white font-bold">0.82 km²</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 text-sm">Efficiency</span>
                    <span className="text-green-400 font-bold">94.3%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Alerts */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-red-500/20 to-pink-500/20 rounded-2xl blur-xl" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-2xl p-6 backdrop-blur-xl">
                <h3 className="text-lg font-bold text-red-400 mb-4">⚠️ System Alerts</h3>

                <div className="space-y-2 text-sm">
                  <div className="px-3 py-2 bg-green-500/10 border border-green-500/30 rounded-lg text-green-300">
                    ✓ All systems operational
                  </div>
                  <div className="px-3 py-2 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-yellow-300">
                    ⚡ Battery at 75%
                  </div>
                  <div className="px-3 py-2 bg-cyan-500/10 border border-cyan-500/30 rounded-lg text-cyan-300">
                    📡 GPS signal strong (10 sats)
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Stats Bar */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[
            { label: 'Velocity', value: `${telemetry.velocity.toFixed(2)} m/s`, icon: '🚀' },
            { label: 'Heading', value: `${telemetry.heading.toFixed(1)}°`, icon: '🧭' },
            { label: 'Altitude', value: '112.5 m', icon: '📏' },
            { label: 'Temperature', value: '28.4°C', icon: '🌡️' },
            { label: 'Humidity', value: '67%', icon: '💧' },
            { label: 'Wind Speed', value: '2.1 m/s', icon: '💨' }
          ].map((stat, i) => (
            <div key={i} className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl blur-md" />
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-xl p-4 backdrop-blur-xl text-center">
                <div className="text-2xl mb-1">{stat.icon}</div>
                <div className="text-xs text-slate-500 mb-1">{stat.label}</div>
                <div className="text-lg font-bold text-white">{stat.value}</div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <style jsx>{`
        @keyframes gridScroll {
          0% { transform: translateY(0); }
          100% { transform: translateY(60px); }
        }
      `}</style>
    </div>
  );
}
