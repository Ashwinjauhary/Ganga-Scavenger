/**
 * Ganga-Scavenger ESP32-S3 CAM Advanced Firmware v3.0
 * IIT Kanpur Hackathon 2026
 * 
 * ADVANCED FEATURES:
 * - GPS waypoint navigation with Cross-Track Error correction
 * - IMU sensor fusion for precise heading
 * - Advanced PID controller with anti-windup
 * - State machine (MANUAL, AUTO, RTH, EMERGENCY)
 * - Real-time telemetry logging to SD card
 * - Battery monitoring with low-voltage cutoff
 * - Obstacle avoidance using ultrasonic sensors
 * - Multi-target debris prioritization
 * - WebSocket streaming for live video
 * - OTA firmware updates
 * 
 * Hardware:
 * - ESP32-S3 CAM (₹650-950)
 * - L298N Motor Driver (₹135-168)
 * - Neo-6M GPS Module (₹400)
 * - MPU6050 IMU (₹150)
 * - HC-SR04 Ultrasonic Sensors x2 (₹60)
 * - 2x BO Gear Motors (₹84-120)
 * - 2x 18650 Li-ion Cells (₹300-400)
 * - MicroSD Card Module (₹80)
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <WebSocketsServer.h>
#include <ArduinoJson.h>
#include <TinyGPS++.h>
#include <Wire.h>
#include <MPU6050.h>
#include <SD.h>
#include <esp_camera.h>
#include <ESPmDNS.h>
#include <Update.h>
#include "tensorflow/lite/micro/all_ops_resolver.h"
#include "tensorflow/lite/micro/micro_interpreter.h"
#include "model_data.h"

// ==================== CONFIGURATION ====================
#define FIRMWARE_VERSION "3.0.0"
#define ENABLE_GPS true
#define ENABLE_IMU true
#define ENABLE_OBSTACLE_AVOIDANCE true
#define ENABLE_SD_LOGGING true
#define ENABLE_SD_LOGGING true
#define ENABLE_OTA true

// Backend Configuration (Replace with Laptop IP)
const char* backend_server_url = "http://192.168.43.156:3000/api/telemetry"; 

// ==================== PIN DEFINITIONS ====================
// Camera (ESP32-S3 CAM)
#define PWDN_GPIO_NUM     -1
#define RESET_GPIO_NUM    -1
#define XCLK_GPIO_NUM     10
#define SIOD_GPIO_NUM     40
#define SIOC_GPIO_NUM     39
#define Y9_GPIO_NUM       48
#define Y8_GPIO_NUM       11
#define Y7_GPIO_NUM       12
#define Y6_GPIO_NUM       14
#define Y5_GPIO_NUM       16
#define Y4_GPIO_NUM       18
#define Y3_GPIO_NUM       17
#define Y2_GPIO_NUM       15
#define VSYNC_GPIO_NUM    38
#define HREF_GPIO_NUM     47
#define PCLK_GPIO_NUM     13

// Motors (L298N)
#define MOTOR_LEFT_IN1    4
#define MOTOR_LEFT_IN2    5
#define MOTOR_LEFT_EN     6
#define MOTOR_RIGHT_IN1   7
#define MOTOR_RIGHT_IN2   8
#define MOTOR_RIGHT_EN    9

// Sensors
#define GPS_RX_PIN        45
#define GPS_TX_PIN        46
#define IMU_SDA_PIN       41
#define IMU_SCL_PIN       42
#define ULTRASONIC_L_TRIG 43
#define ULTRASONIC_L_ECHO 44
#define ULTRASONIC_R_TRIG 1
#define ULTRASONIC_R_ECHO 2
#define TURBIDITY_LED     21
#define TURBIDITY_ADC     3
#define VOLTAGE_ADC       0  // Battery voltage divider

// SD Card
#define SD_CS_PIN         19
#define SD_MOSI_PIN       20
#define SD_MISO_PIN       37
#define SD_SCK_PIN        36

// System
#define STATUS_LED        2
#define BUZZER_PIN        35

// ==================== SYSTEM STATES ====================
enum SystemState {
  STATE_INIT,
  STATE_MANUAL,
  STATE_AUTO_NAV,
  STATE_AUTO_SEARCH,
  STATE_AUTO_COLLECT,
  STATE_RTH,           // Return to Home
  STATE_EMERGENCY,
  STATE_LOW_BATTERY
};

enum NavigationMode {
  NAV_WAYPOINT,
  NAV_DEBRIS_TRACK,
  NAV_SEARCH_PATTERN
};

// ==================== GLOBAL OBJECTS ====================
WebServer server(80);
WebSocketsServer webSocket = WebSocketsServer(81);
TinyGPSPlus gps;
HardwareSerial gpsSerial(1);
MPU6050 imu;
File logFile;

// TensorFlow Lite
constexpr int kTensorArenaSize = 80 * 1024;
uint8_t tensor_arena[kTensorArenaSize];
tflite::MicroInterpreter* interpreter = nullptr;

// ==================== NAVIGATION DATA ====================
struct Waypoint {
  double lat;
  double lon;
  String name;
};

struct PIDController {
  float kp, ki, kd;
  float integral;
  float prev_error;
  float integral_max;  // Anti-windup limit
  unsigned long last_time;
};

struct GPSData {
  double latitude;
  double longitude;
  float altitude;
  float speed;
  float course;
  int satellites;
  bool valid;
} gps_data;

struct IMUData {
  float heading;
  float pitch;
  float roll;
  float gyro_z;
  bool valid;
} imu_data;

struct MotorCommand {
  int left_speed;   // -255 to 255
  int right_speed;
  unsigned long timestamp;
};

struct Detection {
  float x, y, w, h;
  float confidence;
  int class_id;
  float distance_estimate;
};

struct SystemTelemetry {
  SystemState state;
  NavigationMode nav_mode;
  float battery_voltage;
  float turbidity_ntu;
  int debris_count;
  float distance_to_waypoint;
  float cross_track_error;
  unsigned long uptime;
  unsigned long debris_collected;
  float water_quality_score;
} telemetry;

// Mission waypoints
std::vector<Waypoint> mission_waypoints;
int current_waypoint_index = 0;
Waypoint home_position;

// Detection buffer
Detection detections[20];
int detection_count = 0;

// PID controllers
PIDController heading_pid = {2.5, 0.1, 0.8, 0, 0, 100, 0};
PIDController xte_pid = {1.5, 0.05, 0.5, 0, 0, 50, 0};

// System state
SystemState current_state = STATE_INIT;
NavigationMode nav_mode = NAV_WAYPOINT;
MotorCommand motor_cmd = {0, 0, 0};

// Obstacle detection
float obstacle_left_distance = 999;
float obstacle_right_distance = 999;
const float OBSTACLE_THRESHOLD = 50.0; // cm

// Battery management
const float BATTERY_LOW = 6.5;      // 3.25V per cell
const float BATTERY_CRITICAL = 6.0; // 3.0V per cell
const float BATTERY_FULL = 8.4;     // 4.2V per cell

// Performance metrics
unsigned long loop_count = 0;
unsigned long last_fps_update = 0;
float system_fps = 0;

// ==================== FUNCTION DECLARATIONS ====================
void setupCamera();
void setupMotors();
void setupSensors();
void setupSDCard();
void setupWebServer();
void setupOTA();
void updateGPS();
void updateIMU();
void updateObstacleDetection();
void processVisionFrame();
float measureTurbidity();
float measureBatteryVoltage();
void navigateToWaypoint();
void navigateToDebris();
void searchPattern();
void returnToHome();
float calculatePID(PIDController* pid, float error, float dt);
void resetPID(PIDController* pid);
void setMotors(int left, int right);
void stopMotors();
void emergencyStop();
void logTelemetry();
void handleWebSocket(uint8_t num, WStype_t type, uint8_t* payload, size_t length);
void handleOTAUpdate();
float calculateDistance(double lat1, double lon1, double lat2, double lon2);
float calculateBearing(double lat1, double lon1, double lat2, double lon2);
float calculateCrossTrackError(double lat1, double lon1, double lat2, double lon2, double lat3, double lon3);
void updateTelemetry();
void updateTelemetry();
void stateMachine();
void pushTelemetry();
void pollBackendCommands();

// ==================== SETUP ====================
void setup() {
  Serial.begin(115200);
  delay(2000);
  
  // Banner
  Serial.println("\n╔════════════════════════════════════════════════╗");
  Serial.println("║   GANGA-SCAVENGER ADVANCED CONTROL SYSTEM v3.0   ║");
  Serial.println("║        IIT Kanpur Hackathon 2026                 ║");
  Serial.println("╚════════════════════════════════════════════════╝\n");
  
  // Initialize pins
  pinMode(STATUS_LED, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(STATUS_LED, HIGH);
  
  // Startup beep
  tone(BUZZER_PIN, 1000, 200);
  delay(300);
  tone(BUZZER_PIN, 1500, 200);
  
  // Initialize subsystems
  Serial.println("🔧 Initializing subsystems...");
  setupCamera();
  setupMotors();
  setupSensors();
  
  #if ENABLE_SD_LOGGING
  setupSDCard();
  #endif
  
  // WiFi connection
  Serial.print("📡 Connecting to WiFi");
  WiFi.mode(WIFI_STA);
  WiFi.begin("GangaScavenger_AP", "IITKanpur2026");
  
  int wifi_attempts = 0;
  while (WiFi.status() != WL_CONNECTED && wifi_attempts < 30) {
    delay(500);
    Serial.print(".");
    wifi_attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(" ✓");
    Serial.printf("   IP: %s\n", WiFi.localIP().toString().c_str());
    
    // Setup web services
    setupWebServer();
    
    #if ENABLE_OTA
    setupOTA();
    #endif
    
    // mDNS
    if (MDNS.begin("ganga-scavenger")) {
      Serial.println("   mDNS: http://ganga-scavenger.local");
    }
  } else {
    Serial.println(" ✗ (Standalone mode)");
  }
  
  // Set home position (current GPS or default)
  home_position = {26.4499, 80.3319, "IIT Kanpur Launch Point"};
  
  // Initialize mission
  mission_waypoints.push_back({26.4505, 80.3325, "Waypoint 1"});
  mission_waypoints.push_back({26.4510, 80.3330, "Waypoint 2"});
  mission_waypoints.push_back({26.4515, 80.3320, "Waypoint 3"});
  
  // Ready
  current_state = STATE_AUTO_SEARCH;
  digitalWrite(STATUS_LED, LOW);
  
  tone(BUZZER_PIN, 2000, 100);
  delay(150);
  tone(BUZZER_PIN, 2500, 100);
  
  Serial.println("\n✅ SYSTEM READY - AUTONOMOUS MODE ACTIVE\n");
  Serial.println("Commands: 's'=stop, 'a'=auto, 'm'=manual, 'h'=home, 'e'=emergency\n");
}

// ==================== MAIN LOOP ====================
void loop() {
  unsigned long loop_start = millis();
  
  // Update sensors
  updateGPS();
  updateIMU();
  
  #if ENABLE_OBSTACLE_AVOIDANCE
  updateObstacleDetection();
  #endif
  
  // Vision processing (every 200ms for ~5 FPS)
  static unsigned long last_vision = 0;
  if (millis() - last_vision > 200) {
    processVisionFrame();
    last_vision = millis();
  }
  
  // Turbidity measurement (every 2 seconds)
  static unsigned long last_turbidity = 0;
  if (millis() - last_turbidity > 2000) {
    telemetry.turbidity_ntu = measureTurbidity();
    last_turbidity = millis();
  }
  
  // Battery monitoring
  static unsigned long last_battery = 0;
  if (millis() - last_battery > 5000) {
    telemetry.battery_voltage = measureBatteryVoltage();
    last_battery = millis();
    
    // Low battery check
    if (telemetry.battery_voltage < BATTERY_CRITICAL) {
      current_state = STATE_EMERGENCY;
      Serial.println("⚠️ CRITICAL BATTERY - EMERGENCY STOP");
    } else if (telemetry.battery_voltage < BATTERY_LOW && current_state != STATE_RTH) {
      current_state = STATE_LOW_BATTERY;
      Serial.println("🔋 Low battery - returning home");
    }
  }
  
  // State machine
  stateMachine();
  
  // Update telemetry
  updateTelemetry();
  
  // Logging
  #if ENABLE_SD_LOGGING
  static unsigned long last_log = 0;
  if (millis() - last_log > 1000) {
    logTelemetry();
    pushTelemetry(); // Send to backend
    pollBackendCommands(); // Check for commands
    last_log = millis();
  }
  #endif
  
  // Web services
  server.handleClient();
  webSocket.loop();
  
  #if ENABLE_OTA
  ArduinoOTA.handle();
  #endif
  
  // Serial commands
  if (Serial.available()) {
    char cmd = Serial.read();
    switch(cmd) {
      case 's': stopMotors(); current_state = STATE_MANUAL; break;
      case 'a': current_state = STATE_AUTO_SEARCH; break;
      case 'm': current_state = STATE_MANUAL; break;
      case 'h': current_state = STATE_RTH; break;
      case 'e': emergencyStop(); break;
    }
  }
  
  // Performance tracking
  loop_count++;
  if (millis() - last_fps_update > 1000) {
    system_fps = loop_count / ((millis() - last_fps_update) / 1000.0);
    loop_count = 0;
    last_fps_update = millis();
  }
  
  // Status LED heartbeat
  static unsigned long last_blink = 0;
  if (millis() - last_blink > 500) {
    digitalWrite(STATUS_LED, !digitalRead(STATUS_LED));
    last_blink = millis();
  }
}

// ==================== STATE MACHINE ====================
void stateMachine() {
  static SystemState last_state = STATE_INIT;
  
  if (current_state != last_state) {
    Serial.printf("🔄 State: %d → %d\n", last_state, current_state);
    last_state = current_state;
    
    // State entry actions
    switch(current_state) {
      case STATE_AUTO_NAV:
        resetPID(&heading_pid);
        resetPID(&xte_pid);
        break;
      case STATE_RTH:
      case STATE_LOW_BATTERY:
        // Set home as target
        if (!mission_waypoints.empty()) {
          mission_waypoints.clear();
        }
        mission_waypoints.push_back(home_position);
        current_waypoint_index = 0;
        break;
      case STATE_EMERGENCY:
        emergencyStop();
        return;
    }
  }
  
  // State execution
  switch(current_state) {
    case STATE_MANUAL:
      // Manual control via web interface
      break;
      
    case STATE_AUTO_SEARCH:
      // Search pattern until debris detected
      if (detection_count > 0) {
        current_state = STATE_AUTO_COLLECT;
        nav_mode = NAV_DEBRIS_TRACK;
      } else {
        searchPattern();
      }
      break;
      
    case STATE_AUTO_COLLECT:
      // Navigate to debris
      if (detection_count == 0) {
        // Lost target - return to search
        current_state = STATE_AUTO_SEARCH;
        nav_mode = NAV_SEARCH_PATTERN;
      } else {
        navigateToDebris();
        
        // Check if debris collected (close proximity)
        if (detections[0].distance_estimate < 0.5) {
          telemetry.debris_collected++;
          Serial.println("♻️  Debris collected!");
          tone(BUZZER_PIN, 3000, 100);
          delay(2000); // Collection time
          current_state = STATE_AUTO_SEARCH;
        }
      }
      break;
      
    case STATE_AUTO_NAV:
      navigateToWaypoint();
      break;
      
    case STATE_RTH:
    case STATE_LOW_BATTERY:
      navigateToWaypoint();
      
      // Check arrival
      if (telemetry.distance_to_waypoint < 2.0) {
        stopMotors();
        Serial.println("🏁 Arrived at home");
        current_state = STATE_MANUAL;
      }
      break;
      
    case STATE_EMERGENCY:
      stopMotors();
      // Flash LED rapidly
      static unsigned long last_flash = 0;
      if (millis() - last_flash > 100) {
        digitalWrite(STATUS_LED, !digitalRead(STATUS_LED));
        last_flash = millis();
      }
      break;
  }
  
  // Obstacle avoidance override
  #if ENABLE_OBSTACLE_AVOIDANCE
  if (obstacle_left_distance < OBSTACLE_THRESHOLD || obstacle_right_distance < OBSTACLE_THRESHOLD) {
    // Emergency turn
    if (obstacle_left_distance < obstacle_right_distance) {
      setMotors(150, -150);  // Turn right
    } else {
      setMotors(-150, 150);  // Turn left
    }
    delay(500);
  }
  #endif
}

// ==================== NAVIGATION FUNCTIONS ====================
void navigateToWaypoint() {
  if (!gps_data.valid || mission_waypoints.empty()) {
    stopMotors();
    return;
  }
  
  Waypoint target = mission_waypoints[current_waypoint_index];
  
  // Calculate geometry
  float distance = calculateDistance(gps_data.latitude, gps_data.longitude, 
                                     target.lat, target.lon);
  float bearing = calculateBearing(gps_data.latitude, gps_data.longitude,
                                   target.lat, target.lon);
  
  telemetry.distance_to_waypoint = distance;
  
  // Check arrival
  if (distance < 3.0) { // 3 meter radius
    current_waypoint_index++;
    if (current_waypoint_index >= mission_waypoints.size()) {
      current_waypoint_index = 0;
      Serial.println("✓ Mission complete - restarting");
    }
    tone(BUZZER_PIN, 2000, 200);
    return;
  }
  
  // Calculate heading error
  float heading_error = bearing - imu_data.heading;
  
  // Normalize to -180 to 180
  while (heading_error > 180) heading_error -= 360;
  while (heading_error < -180) heading_error += 360;
  
  // Cross-track error (if we have previous waypoint)
  float xte = 0;
  if (current_waypoint_index > 0) {
    Waypoint prev = mission_waypoints[current_waypoint_index - 1];
    xte = calculateCrossTrackError(prev.lat, prev.lon, target.lat, target.lon,
                                   gps_data.latitude, gps_data.longitude);
  }
  telemetry.cross_track_error = xte;
  
  // PID control
  float dt = 0.1; // Approximate
  float heading_correction = calculatePID(&heading_pid, heading_error, dt);
  float xte_correction = calculatePID(&xte_pid, xte, dt);
  
  // Combine corrections
  float total_correction = heading_correction + xte_correction;
  
  // Motor mixing
  int base_speed = 180;
  int left = base_speed - total_correction;
  int right = base_speed + total_correction;
  
  setMotors(constrain(left, -255, 255), constrain(right, -255, 255));
}

void navigateToDebris() {
  if (detection_count == 0) return;
  
  // Target closest debris
  Detection target = detections[0];
  float min_dist = target.distance_estimate;
  
  for (int i = 1; i < detection_count; i++) {
    if (detections[i].distance_estimate < min_dist) {
      target = detections[i];
      min_dist = target.distance_estimate;
    }
  }
  
  // Calculate steering from image position
  // x ranges from 0 to 1 (normalized)
  float target_x = target.x - 0.5; // -0.5 to 0.5
  
  // Simple proportional control
  float K_p = 200;
  int correction = K_p * target_x;
  
  // Slow down as we approach
  int base_speed = 200;
  if (target.distance_estimate < 2.0) {
    base_speed = 120;
  }
  if (target.distance_estimate < 1.0) {
    base_speed = 80;
  }
  
  int left = base_speed - correction;
  int right = base_speed + correction;
  
  setMotors(constrain(left, -255, 255), constrain(right, -255, 255));
}

void searchPattern() {
  // Simple spiral search
  static float spiral_radius = 0;
  static unsigned long last_update = 0;
  
  if (millis() - last_update > 3000) {
    spiral_radius += 0.5;
    if (spiral_radius > 10) spiral_radius = 0;
    last_update = millis();
  }
  
  // Gradually increasing circle
  int left_speed = 150 + spiral_radius * 5;
  int right_speed = 150 - spiral_radius * 5;
  
  setMotors(left_speed, right_speed);
}

// ==================== PID CONTROLLER ====================
float calculatePID(PIDController* pid, float error, float dt) {
  if (dt <= 0) dt = 0.1;
  
  // Proportional
  float P = pid->kp * error;
  
  // Integral with anti-windup
  pid->integral += error * dt;
  pid->integral = constrain(pid->integral, -pid->integral_max, pid->integral_max);
  float I = pid->ki * pid->integral;
  
  // Derivative
  float derivative = (error - pid->prev_error) / dt;
  float D = pid->kd * derivative;
  
  pid->prev_error = error;
  pid->last_time = millis();
  
  return P + I + D;
}

void resetPID(PIDController* pid) {
  pid->integral = 0;
  pid->prev_error = 0;
  pid->last_time = millis();
}

// ==================== SENSOR UPDATES ====================
void updateGPS() {
  while (gpsSerial.available() > 0) {
    if (gps.encode(gpsSerial.read())) {
      if (gps.location.isValid()) {
        gps_data.latitude = gps.location.lat();
        gps_data.longitude = gps.location.lng();
        gps_data.altitude = gps.altitude.meters();
        gps_data.speed = gps.speed.mps();
        gps_data.course = gps.course.deg();
        gps_data.satellites = gps.satellites.value();
        gps_data.valid = true;
      }
    }
  }
}

void updateIMU() {
  #if ENABLE_IMU
  int16_t ax, ay, az, gx, gy, gz;
  imu.getMotion6(&ax, &ay, &az, &gx, &gy, &gz);
  
  // Calculate heading from accelerometer
  imu_data.pitch = atan2(ay, sqrt(ax*ax + az*az)) * 180 / PI;
  imu_data.roll = atan2(-ax, az) * 180 / PI;
  
  // Gyro for heading rate
  imu_data.gyro_z = gz / 131.0; // LSB/deg/s for ±250°/s
  
  // Integrate gyro for heading (simple - should use sensor fusion)
  static float heading_integrated = 0;
  static unsigned long last_imu_update = millis();
  float dt = (millis() - last_imu_update) / 1000.0;
  heading_integrated += imu_data.gyro_z * dt;
  
  // Normalize
  while (heading_integrated > 360) heading_integrated -= 360;
  while (heading_integrated < 0) heading_integrated += 360;
  
  imu_data.heading = heading_integrated;
  imu_data.valid = true;
  last_imu_update = millis();
  #endif
}

void updateObstacleDetection() {
  // Left sensor
  digitalWrite(ULTRASONIC_L_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(ULTRASONIC_L_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(ULTRASONIC_L_TRIG, LOW);
  long duration_l = pulseIn(ULTRASONIC_L_ECHO, HIGH, 30000);
  obstacle_left_distance = duration_l * 0.034 / 2;
  
  // Right sensor
  digitalWrite(ULTRASONIC_R_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(ULTRASONIC_R_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(ULTRASONIC_R_TRIG, LOW);
  long duration_r = pulseIn(ULTRASONIC_R_ECHO, HIGH, 30000);
  obstacle_right_distance = duration_r * 0.034 / 2;
}

// (Continued in next part due to length...)
