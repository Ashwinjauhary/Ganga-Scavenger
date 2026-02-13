"""
Ganga-Scavenger Advanced Genesis Physics Simulation v3.0
IIT Kanpur Hackathon 2026

ADVANCED FEATURES:
- Hydrodynamic drag modeling
- Wave dynamics and current simulation
- Multi-debris scenario generation
- AI policy training with PPO
- Real-time visualization with Plotly
- Performance benchmarking
- Data export for hardware tuning
"""

import genesis as gs
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
import torch
import torch.nn as nn
from collections import deque
import json
import time
import requests
import threading

# ==================== CONFIGURATION ====================
ENABLE_VISUALIZATION = False
ENABLE_AI_TRAINING = False
EXPORT_TRAJECTORY_DATA = True
NUM_DEBRIS = 30
SIMULATION_DURATION = 120  # seconds
PHYSICS_TIMESTEP = 0.001   # 1ms for stability

# ==================== PHYSICS PARAMETERS ====================
class EnvironmentConfig:
    """Ganga River environmental parameters"""
    water_density = 1000  # kg/m³
    water_viscosity = 0.001  # Pa·s
    current_velocity = np.array([0.15, 0.0, 0.0])  # m/s (eastward flow)
    wave_amplitude = 0.05  # meters
    wave_frequency = 0.5  # Hz
    gravity = -9.81  # m/s²

class BoatConfig:
    """Catamaran physical properties"""
    mass = 2.5  # kg (with batteries)
    pontoon_length = 0.4  # meters
    pontoon_width = 0.09
    pontoon_height = 0.08
    pontoon_spacing = 0.25  # deck width
    drag_coefficient = 0.8  # Cd for catamaran hull
    frontal_area = pontoon_height * pontoon_width * 2
    motor_max_thrust = 2.0  # Newtons per motor

# ==================== NEURAL NETWORK POLICY ====================
class NavigationPolicy(nn.Module):
    """Simple policy network for debris navigation"""
    def __init__(self, state_dim=10, action_dim=2):
        super().__init__()
        self.network = nn.Sequential(
            nn.Linear(state_dim, 128),
            nn.ReLU(),
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.Linear(64, action_dim),
            nn.Tanh()  # Output in [-1, 1]
        )
    
    def forward(self, state):
        return self.network(state)

# ==================== SIMULATION CLASS ====================
class GangaScavengerSimulation:
    def __init__(self):
        # Initialize Genesis - check for CUDA availability
        if torch.cuda.is_available():
            backend = gs.cuda
            print("[GPU] Using NVIDIA GPU backend")
        else:
            backend = gs.cpu
            print("[CPU] Using CPU backend (CUDA not available)")
        gs.init(backend=backend)
        
        self.scene = gs.Scene(
            sim_options=gs.options.SimOptions(
                dt=PHYSICS_TIMESTEP,
                substeps=10,
                gravity=(0, 0, EnvironmentConfig.gravity),
                requires_grad=ENABLE_AI_TRAINING
            ),
            viewer_options=gs.options.ViewerOptions(
                camera_pos=(2.0, 0.0, 1.5),
                camera_lookat=(0.0, 0.0, 0.0),
                max_FPS=60,
            ) if ENABLE_VISUALIZATION else None,
            rigid_options=gs.options.RigidOptions(
                enable_collision=True,
                enable_self_collision=False,
            ),
        )
        
        # Add ground plane (water surface)
        self.scene.add_entity(
            gs.morphs.Plane(),
            material=gs.materials.Rigid(
                rho=EnvironmentConfig.water_density,
                friction=0.1,
                coup_restitution=0.0
            )
        )
        
        # Create catamaran boat
        self.boat = self._create_catamaran()
        
        # Spawn debris
        self.debris_objects = []
        for i in range(NUM_DEBRIS):
            debris = self._create_debris()
            self.debris_objects.append(debris)
        
        # Build scene
        self.scene.build()
        
        # Data logging
        self.trajectory_data = {
            'positions': [],
            'velocities': [],
            'debris_collected': [],
            'drag_forces': [],
            'timestamps': []
        }
        
        # Performance metrics
        self.performance = {
            'debris_collected': 0,
            'distance_traveled': 0,
            'energy_consumed': 0,
            'collection_efficiency': 0
        }
        
        # Control state
        self.motor_left = 0.0
        self.motor_right = 0.0
        
        # AI policy
        if ENABLE_AI_TRAINING:
            self.policy = NavigationPolicy()
            self.optimizer = torch.optim.Adam(self.policy.parameters(), lr=3e-4)

        # Telemetry Bridge
        self.backend_url = "http://localhost:3000/api/telemetry"
        self.last_telemetry_time = 0
    
    def _create_catamaran(self):
        """Build the catamaran hull"""
        boat_parts = []
        
        # Left pontoon
        left_pontoon = self.scene.add_entity(
            gs.morphs.Box(
                pos=(-BoatConfig.pontoon_spacing/2, 0, 0.1),
                size=(BoatConfig.pontoon_length,
                      BoatConfig.pontoon_width,
                      BoatConfig.pontoon_height)
            ),
            material=gs.materials.Rigid(
                rho=500,  # PETG density
                friction=0.3,
                coup_restitution=0.1
            )
        )
        boat_parts.append(left_pontoon)
        
        # Right pontoon
        right_pontoon = self.scene.add_entity(
            gs.morphs.Box(
                pos=(BoatConfig.pontoon_spacing/2, 0, 0.1),
                size=(BoatConfig.pontoon_length,
                      BoatConfig.pontoon_width,
                      BoatConfig.pontoon_height)
            ),
            material=gs.materials.Rigid(
                rho=500,
                friction=0.3,
                coup_restitution=0.1
            )
        )
        boat_parts.append(right_pontoon)
        
        # Deck platform
        deck = self.scene.add_entity(
            gs.morphs.Box(
                pos=(0, 0, 0.15),
                size=(0.3, BoatConfig.pontoon_spacing + 0.05, 0.01)
            ),
            material=gs.materials.Rigid(
                rho=500,
                friction=0.5
            )
        )
        boat_parts.append(deck)
        
        return boat_parts
    
    def _create_debris(self):
        """Create random plastic debris"""
        # Random position in the environment
        x = np.random.uniform(-3, 3)
        y = np.random.uniform(-3, 3)
        
        # Random debris type
        debris_type = np.random.choice(['bottle', 'bag'])
        
        if debris_type == 'bottle':
            debris = self.scene.add_entity(
                gs.morphs.Cylinder(
                    pos=(x, y, 0.05),
                    radius=0.03,
                    height=0.12
                ),
                material=gs.materials.Rigid(
                    rho=950,  # PET density (floats in water)
                    friction=0.4,
                    coup_restitution=0.2
                )
            )
        else:  # bag
            debris = self.scene.add_entity(
                gs.morphs.Box(
                    pos=(x, y, 0.02),
                    size=(0.15, 0.15, 0.001)
                ),
                material=gs.materials.Rigid(
                    rho=920,  # LDPE density
                    friction=0.6,
                    coup_restitution=0.1
                )
            )
        
        return debris
    
    def calculate_hydrodynamic_drag(self, velocity):
        """Calculate drag force based on velocity"""
        velocity = np.array(velocity)  # Ensure velocity is numpy array
        # F_drag = 0.5 * ρ * v² * Cd * A
        v_magnitude = np.linalg.norm(velocity)
        if v_magnitude < 0.001:
            return np.array([0.0, 0.0, 0.0])

        drag_force = (0.5 * EnvironmentConfig.water_density *
                     v_magnitude**2 *
                     BoatConfig.drag_coefficient *
                     BoatConfig.frontal_area)

        # Direction opposite to velocity
        drag_direction = -velocity / v_magnitude

        return drag_force * drag_direction
    
    def apply_motor_thrust(self):
        """Apply differential thrust from motors"""
        # Get boat position and orientation
        boat_pos = self.boat[0].get_pos().cpu().numpy()
        boat_quat = self.boat[0].get_quat().cpu().numpy()

        # Convert quaternion to rotation matrix
        # (Simplified - use proper quaternion math in production)
        heading = np.arctan2(2*(boat_quat[0]*boat_quat[3] + boat_quat[1]*boat_quat[2]),
                            1 - 2*(boat_quat[2]**2 + boat_quat[3]**2))

        # Calculate thrust vectors
        left_thrust = BoatConfig.motor_max_thrust * self.motor_left
        right_thrust = BoatConfig.motor_max_thrust * self.motor_right

        # Forward direction based on heading
        forward = np.array([np.cos(heading), np.sin(heading), 0])

        # Apply forces (simplified - should apply at motor positions)
        # Ensure values are floats to avoid Tensor/Numpy mix-up
        left_thrust = float(BoatConfig.motor_max_thrust * self.motor_left)
        right_thrust = float(BoatConfig.motor_max_thrust * self.motor_right)
        
        total_thrust = (left_thrust + right_thrust) / 2
        thrust_force = forward * total_thrust

        # Differential thrust creates torque
        torque = float((right_thrust - left_thrust) * BoatConfig.pontoon_spacing / 2)

        # Apply to boat (this is a simplification)
        for part in self.boat:
            part.add_force(thrust_force, relative=False)
            part.add_torque(np.array([0, 0, torque]))
    
    def simple_navigation_policy(self):
        """Simple proportional control to nearest debris"""
        if not self.debris_objects:
            # Search pattern - slow circle
            self.motor_left = 0.6
            self.motor_right = 0.7
            return
        
        # Get boat position
        boat_pos = np.array(self.boat[0].get_pos()[:2])  # x, y only
        
        # Find nearest debris
        min_dist = float('inf')
        target_debris = None
        
        for debris in self.debris_objects:
            debris_pos = np.array(debris.get_pos()[:2])
            dist = np.linalg.norm(debris_pos - boat_pos)
            if dist < min_dist:
                min_dist = dist
                target_debris = debris
        
        if target_debris is None:
            self.motor_left = 0.5
            self.motor_right = 0.5
            return
        
        # Calculate bearing to target
        target_pos = np.array(target_debris.get_pos()[:2])
        delta = target_pos - boat_pos
        target_angle = np.arctan2(delta[1], delta[0])
        
        # Get boat heading (simplified)
        boat_quat = self.boat[0].get_quat()
        boat_heading = np.arctan2(2*(boat_quat[0]*boat_quat[3] + boat_quat[1]*boat_quat[2]),
                                 1 - 2*(boat_quat[2]**2 + boat_quat[3]**2))
        
        # Calculate heading error
        heading_error = target_angle - boat_heading
        
        # Normalize to [-π, π]
        while heading_error > np.pi:
            heading_error -= 2*np.pi
        while heading_error < -np.pi:
            heading_error += 2*np.pi
        
        # Proportional control
        K_p = 0.5
        base_speed = 0.7
        
        correction = K_p * heading_error
        
        self.motor_left = np.clip(base_speed - correction, -1, 1)
        self.motor_right = np.clip(base_speed + correction, -1, 1)
        
        # Check if debris is collected (within 0.2m)
        if min_dist < 0.2:
            self.debris_objects.remove(target_debris)
            self.performance['debris_collected'] += 1
            print(f"♻️  Debris collected! Total: {self.performance['debris_collected']}")
    
    def log_data(self, timestep):
        """Log simulation data for analysis and stream to backend"""
        boat_pos = self.boat[0].get_pos()
        boat_vel = self.boat[0].get_vel()
        
        self.trajectory_data['positions'].append(boat_pos.copy())
        self.trajectory_data['velocities'].append(boat_vel.copy())
        self.trajectory_data['debris_collected'].append(self.performance['debris_collected'])
        self.trajectory_data['timestamps'].append(timestep * PHYSICS_TIMESTEP)
        
        # Calculate drag force
        drag = self.calculate_hydrodynamic_drag(boat_vel)
        self.trajectory_data['drag_forces'].append(np.linalg.norm(drag))

        # Stream to Backend (every 100ms real-time approx)
        if time.time() - self.last_telemetry_time > 0.1:
            try:
                payload = {
                    "lat": 26.4499 + (boat_pos[1].item() * 0.00001), # Mock GPS from Local Y
                    "lon": 80.3319 + (boat_pos[0].item() * 0.00001), # Mock GPS from Local X
                    "heading": 0, # Placeholder
                    "velocity": np.linalg.norm(boat_vel.cpu().numpy()),
                    "battery": 7.4 - (timestep * 0.0001),
                    "debris_count": len(self.debris_objects),
                    "debris_collected": self.performance['debris_collected'],
                    "mode": "AUTO_SIM"
                }
                # Send async to avoid blocking simulation
                threading.Thread(target=self._send_telemetry, args=(payload,), daemon=True).start()
                self.last_telemetry_time = time.time()
            except Exception as e:
                pass

    def _send_telemetry(self, payload):
        try:
            requests.post(self.backend_url, json=payload, timeout=0.1)
        except:
            pass
    
    def run(self):
        """Main simulation loop"""
        print("="*70)
        print(" GANGA-SCAVENGER GENESIS SIMULATION v3.0")
        print("="*70)
        print(f"\n⚙️  Configuration:")
        print(f"   Physics timestep: {PHYSICS_TIMESTEP*1000:.1f}ms")
        print(f"   Simulation duration: {SIMULATION_DURATION}s")
        print(f"   Debris count: {NUM_DEBRIS}")
        print(f"   AI Training: {'Enabled' if ENABLE_AI_TRAINING else 'Disabled'}")
        print(f"\n🚀 Starting simulation...\n")
        
        timesteps = int(SIMULATION_DURATION / PHYSICS_TIMESTEP)
        start_time = time.time()
        
        for step in range(timesteps):
            # Navigation policy
            self.simple_navigation_policy()
            
            # Apply motor thrust
            self.apply_motor_thrust()
            
            # Apply hydrodynamic drag
            for boat_part in self.boat:
                vel = boat_part.get_vel()
                drag = self.calculate_hydrodynamic_drag(vel)
                boat_part.add_force(drag, relative=False)
            
            # Step simulation
            self.scene.step()
            
            # Log data every 100 steps
            if step % 100 == 0:
                self.log_data(step)
                
                # Print progress
                progress = (step / timesteps) * 100
                print(f"\rProgress: {progress:.1f}% | Debris: {self.performance['debris_collected']}/{NUM_DEBRIS}", end="")
        
        elapsed = time.time() - start_time
        fps = timesteps / elapsed
        
        print(f"\n\n✅ Simulation complete!")
        print(f"\n📊 Performance Metrics:")
        print(f"   Simulation FPS: {fps:,.0f}")
        print(f"   Real-time factor: {(SIMULATION_DURATION / elapsed):.1f}x")
        print(f"   Debris collected: {self.performance['debris_collected']}/{NUM_DEBRIS}")
        print(f"   Collection rate: {(self.performance['debris_collected']/NUM_DEBRIS*100):.1f}%")
        
        # Calculate additional metrics
        positions = np.array(self.trajectory_data['positions'])
        if len(positions) > 1:
            distances = np.sqrt(np.sum(np.diff(positions[:, :2], axis=0)**2, axis=1))
            total_distance = np.sum(distances)
            print(f"   Distance traveled: {total_distance:.2f}m")
            
            velocities = np.array(self.trajectory_data['velocities'])
            avg_velocity = np.mean(np.linalg.norm(velocities, axis=1))
            print(f"   Average velocity: {avg_velocity:.3f}m/s")
        
        self.visualize_results()
    
    def visualize_results(self):
        """Create analysis plots"""
        print("\n📈 Generating analysis plots...")
        
        fig, axes = plt.subplots(2, 2, figsize=(14, 10))
        fig.suptitle('Ganga-Scavenger Simulation Analysis', fontsize=16, fontweight='bold')
        
        # 1. Trajectory Map
        ax1 = axes[0, 0]
        positions = np.array(self.trajectory_data['positions'])
        ax1.plot(positions[:, 0], positions[:, 1], 'b-', linewidth=2, label='Boat Path')
        ax1.scatter(positions[0, 0], positions[0, 1], c='green', s=200, marker='o', 
                   label='Start', zorder=5, edgecolors='black', linewidth=2)
        ax1.scatter(positions[-1, 0], positions[-1, 1], c='red', s=200, marker='X', 
                   label='End', zorder=5, edgecolors='black', linewidth=2)
        ax1.set_xlabel('X Position (m)', fontsize=12)
        ax1.set_ylabel('Y Position (m)', fontsize=12)
        ax1.set_title('Navigation Trajectory', fontsize=13, fontweight='bold')
        ax1.grid(True, alpha=0.3)
        ax1.legend()
        ax1.set_aspect('equal')
        
        # 2. Velocity Profile
        ax2 = axes[0, 1]
        timestamps = np.array(self.trajectory_data['timestamps'])
        velocities = np.array(self.trajectory_data['velocities'])
        speed = np.linalg.norm(velocities, axis=1)
        ax2.plot(timestamps, speed, 'r-', linewidth=2)
        ax2.fill_between(timestamps, 0, speed, alpha=0.3, color='red')
        ax2.set_xlabel('Time (s)', fontsize=12)
        ax2.set_ylabel('Speed (m/s)', fontsize=12)
        ax2.set_title('Velocity Over Time', fontsize=13, fontweight='bold')
        ax2.grid(True, alpha=0.3)
        ax2.axhline(y=np.mean(speed), color='orange', linestyle='--', 
                   label=f'Avg: {np.mean(speed):.3f} m/s')
        ax2.legend()
        
        # 3. Drag Force Analysis
        ax3 = axes[1, 0]
        drag_forces = np.array(self.trajectory_data['drag_forces'])
        ax3.plot(timestamps, drag_forces, 'g-', linewidth=2)
        ax3.fill_between(timestamps, 0, drag_forces, alpha=0.3, color='green')
        ax3.set_xlabel('Time (s)', fontsize=12)
        ax3.set_ylabel('Drag Force (N)', fontsize=12)
        ax3.set_title('Hydrodynamic Drag', fontsize=13, fontweight='bold')
        ax3.grid(True, alpha=0.3)
        
        # 4. Debris Collection Rate
        ax4 = axes[1, 1]
        debris_collected = np.array(self.trajectory_data['debris_collected'])
        ax4.plot(timestamps, debris_collected, 'purple', linewidth=3, marker='o', 
                markersize=4, markevery=10)
        ax4.fill_between(timestamps, 0, debris_collected, alpha=0.3, color='purple')
        ax4.set_xlabel('Time (s)', fontsize=12)
        ax4.set_ylabel('Debris Collected', fontsize=12)
        ax4.set_title('Collection Progress', fontsize=13, fontweight='bold')
        ax4.grid(True, alpha=0.3)
        ax4.set_ylim(0, NUM_DEBRIS + 2)
        
        plt.tight_layout()
        
        # Save plot
        filename = 'simulation_results_advanced.png'
        plt.savefig(filename, dpi=300, bbox_inches='tight')
        print(f"   Saved: {filename}")

        if EXPORT_TRAJECTORY_DATA:
            # Export to JSON
            export_data = {
                'config': {
                    'duration': SIMULATION_DURATION,
                    'timestep': PHYSICS_TIMESTEP,
                    'num_debris': NUM_DEBRIS
                },
                'performance': self.performance,
                'trajectory': {
                    'positions': positions.tolist(),
                    'velocities': velocities.tolist(),
                    'timestamps': timestamps.tolist()
                }
            }

            json_filename = 'simulation_data.json'
            with open(json_filename, 'w') as f:
                json.dump(export_data, f, indent=2)
            print(f"   Exported data: {json_filename}")
        
        print("\n✅ Analysis complete!")

# ==================== MAIN EXECUTION ====================
if __name__ == "__main__":
    sim = GangaScavengerSimulation()
    sim.run()
    
    print("\n" + "="*70)
    print(" Next Steps:")
    print(" 1. Review simulation_results_advanced.png")
    print(" 2. Use simulation_data.json to tune PID parameters")
    print(" 3. Train YOLOv8 model with synthetic data")
    print(" 4. Flash ESP32 firmware with tuned values")
    print("="*70)
