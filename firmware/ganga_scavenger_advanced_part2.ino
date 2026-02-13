// ==================== VISION PROCESSING ====================
void processVisionFrame() {
  camera_fb_t* fb = esp_camera_fb_get();
  if (!fb) return;
  
  // Prepare input tensor
  TfLiteTensor* input = interpreter->input(0);
  int input_h = input->dims->data[1];
  int input_w = input->dims->data[2];
  
  // Resize and normalize (simplified)
  for (int y = 0; y < input_h; y++) {
    for (int x = 0; x < input_w; x++) {
      int src_x = x * fb->width / input_w;
      int src_y = y * fb->height / input_h;
      int src_idx = (src_y * fb->width + src_x) * 2;
      
      uint16_t pixel = *(uint16_t*)(fb->buf + src_idx);
      uint8_t r = (pixel >> 11) << 3;
      uint8_t g = ((pixel >> 5) & 0x3F) << 2;
      uint8_t b = (pixel & 0x1F) << 3;
      
      int idx = (y * input_w + x) * 3;
      input->data.f[idx + 0] = (r / 127.5f) - 1.0f;
      input->data.f[idx + 1] = (g / 127.5f) - 1.0f;
      input->data.f[idx + 2] = (b / 127.5f) - 1.0f;
    }
  }
  
  // Inference
  if (interpreter->Invoke() == kTfLiteOk) {
    TfLiteTensor* output = interpreter->output(0);
    detection_count = 0;
    
    int num_predictions = output->dims->data[1];
    
    for (int i = 0; i < num_predictions && detection_count < 20; i++) {
      float conf = output->data.f[i * 6 + 4];
      
      if (conf > 0.4) {  // Lower threshold for better recall
        detections[detection_count].x = output->data.f[i * 6 + 0];
        detections[detection_count].y = output->data.f[i * 6 + 1];
        detections[detection_count].w = output->data.f[i * 6 + 2];
        detections[detection_count].h = output->data.f[i * 6 + 3];
        detections[detection_count].confidence = conf;
        detections[detection_count].class_id = (int)output->data.f[i * 6 + 5];
        
        // Estimate distance from bounding box height
        // Assuming average bottle is 25cm tall
        float focal_length = 3.6; // mm (ESP32-CAM typical)
        float sensor_height = 3.6; // mm
        float real_height = 0.25; // meters
        float pixel_height = detections[detection_count].h * input_h;
        detections[detection_count].distance_estimate = 
          (focal_length * real_height * input_h) / (pixel_height * sensor_height);
        
        detection_count++;
      }
    }
    
    telemetry.debris_count = detection_count;
  }
  
  esp_camera_fb_return(fb);
}

// ==================== MOTOR CONTROL ====================
void setMotors(int left, int right) {
  motor_cmd.left_speed = left;
  motor_cmd.right_speed = right;
  motor_cmd.timestamp = millis();
  
  // Left motor
  if (left >= 0) {
    digitalWrite(MOTOR_LEFT_IN1, HIGH);
    digitalWrite(MOTOR_LEFT_IN2, LOW);
    ledcWrite(0, left);
  } else {
    digitalWrite(MOTOR_LEFT_IN1, LOW);
    digitalWrite(MOTOR_LEFT_IN2, HIGH);
    ledcWrite(0, -left);
  }
  
  // Right motor
  if (right >= 0) {
    digitalWrite(MOTOR_RIGHT_IN1, HIGH);
    digitalWrite(MOTOR_RIGHT_IN2, LOW);
    ledcWrite(1, right);
  } else {
    digitalWrite(MOTOR_RIGHT_IN1, LOW);
    digitalWrite(MOTOR_RIGHT_IN2, HIGH);
    ledcWrite(1, -right);
  }
}

void stopMotors() {
  setMotors(0, 0);
}

void emergencyStop() {
  stopMotors();
  tone(BUZZER_PIN, 1000, 2000);
  Serial.println("🚨 EMERGENCY STOP");
}

// ==================== SENSORS ====================
float measureTurbidity() {
  digitalWrite(TURBIDITY_LED, HIGH);
  delay(10);
  
  int raw = analogRead(TURBIDITY_ADC);
  digitalWrite(TURBIDITY_LED, LOW);
  
  float voltage = raw * (3.3 / 4095.0);
  float ntu = (3.3 - voltage) / 3.3 * 1000.0;
  
  return ntu;
}

float measureBatteryVoltage() {
  int raw = analogRead(VOLTAGE_ADC);
  // Voltage divider: 10kΩ and 2.2kΩ (ratio 5.45)
  float voltage = (raw / 4095.0) * 3.3 * 5.45;
  
  // Low-pass filter
  static float filtered = 7.4;
  filtered = 0.9 * filtered + 0.1 * voltage;
  
  return filtered;
}

// ==================== TELEMETRY ====================
void updateTelemetry() {
  telemetry.state = current_state;
  telemetry.nav_mode = nav_mode;
  telemetry.uptime = millis() / 1000;
  
  // Calculate water quality score (0-100)
  float turbidity_score = max(0, 100 - telemetry.turbidity_ntu / 10.0);
  telemetry.water_quality_score = turbidity_score;
}

void logTelemetry() {
  #if ENABLE_SD_LOGGING
  if (!SD.begin(SD_CS_PIN)) return;
  
  File logFile = SD.open("/telemetry.csv", FILE_APPEND);
  if (!logFile) return;
  
  // CSV format: timestamp, lat, lon, heading, battery, turbidity, debris, state
  logFile.printf("%lu,%.6f,%.6f,%.1f,%.2f,%.1f,%d,%d\n",
    millis(),
    gps_data.latitude,
    gps_data.longitude,
    imu_data.heading,
    telemetry.battery_voltage,
    telemetry.turbidity_ntu,
    telemetry.debris_count,
    current_state
  );
  
  logFile.close();
  #endif
}

// ==================== WEB SERVER ====================
void setupWebServer() {
  // Main dashboard
  server.on("/", []() {
    String html = R"rawliteral(
<!DOCTYPE html>
<html>
<head>
  <title>Ganga-Scavenger Advanced Control</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%);
      color: #e0e0e0;
      padding: 20px;
    }
    .header {
      text-align: center;
      padding: 20px;
      background: linear-gradient(135deg, #00d4ff, #00ff88);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      font-size: 2.5em;
      font-weight: bold;
      margin-bottom: 30px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      max-width: 1400px;
      margin: 0 auto;
    }
    .card {
      background: rgba(30, 35, 50, 0.8);
      border: 1px solid rgba(0, 212, 255, 0.3);
      border-radius: 15px;
      padding: 20px;
      backdrop-filter: blur(10px);
      transition: all 0.3s ease;
    }
    .card:hover {
      border-color: #00d4ff;
      box-shadow: 0 0 30px rgba(0, 212, 255, 0.3);
      transform: translateY(-5px);
    }
    .card-title {
      font-size: 0.9em;
      color: #888;
      margin-bottom: 10px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .card-value {
      font-size: 2.5em;
      font-weight: bold;
      background: linear-gradient(135deg, #00d4ff, #00ff88);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 5px;
    }
    .card-unit {
      font-size: 0.8em;
      color: #666;
    }
    .status-badge {
      display: inline-block;
      padding: 5px 15px;
      border-radius: 20px;
      font-size: 0.9em;
      font-weight: bold;
      margin-top: 10px;
    }
    .status-active { background: #00ff88; color: #000; }
    .status-warning { background: #ffaa00; color: #000; }
    .status-error { background: #ff3366; color: #fff; }
    .map-container {
      grid-column: span 2;
      height: 400px;
      background: #1a1f3a;
      border-radius: 15px;
      overflow: hidden;
      position: relative;
    }
    .controls {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 20px;
    }
    .btn {
      padding: 12px 24px;
      border: none;
      border-radius: 8px;
      font-weight: bold;
      cursor: pointer;
      transition: all 0.3s ease;
      flex: 1;
      min-width: 120px;
    }
    .btn-primary { background: #00d4ff; color: #000; }
    .btn-success { background: #00ff88; color: #000; }
    .btn-danger { background: #ff3366; color: #fff; }
    .btn:hover { transform: scale(1.05); box-shadow: 0 5px 20px rgba(0,0,0,0.3); }
    .progress-bar {
      width: 100%;
      height: 8px;
      background: #1a1f3a;
      border-radius: 10px;
      overflow: hidden;
      margin-top: 10px;
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #00d4ff, #00ff88);
      transition: width 0.5s ease;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .pulse { animation: pulse 2s infinite; }
  </style>
</head>
<body>
  <div class="header">🌊 GANGA-SCAVENGER v3.0</div>
  
  <div class="grid">
    <div class="card">
      <div class="card-title">System State</div>
      <div class="card-value" id="state">INIT</div>
      <div class="status-badge status-active" id="status">Online</div>
    </div>
    
    <div class="card">
      <div class="card-title">Battery</div>
      <div class="card-value" id="battery">7.4</div>
      <div class="card-unit">Volts</div>
      <div class="progress-bar">
        <div class="progress-fill" id="bat-progress" style="width: 75%"></div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-title">Debris Detected</div>
      <div class="card-value pulse" id="debris">0</div>
      <div class="card-unit">Objects</div>
    </div>
    
    <div class="card">
      <div class="card-title">Debris Collected</div>
      <div class="card-value" id="collected">0</div>
      <div class="card-unit">Total</div>
    </div>
    
    <div class="card">
      <div class="card-title">Turbidity</div>
      <div class="card-value" id="turbidity">0</div>
      <div class="card-unit">NTU</div>
    </div>
    
    <div class="card">
      <div class="card-title">Water Quality</div>
      <div class="card-value" id="quality">100</div>
      <div class="card-unit">Score</div>
    </div>
    
    <div class="card">
      <div class="card-title">GPS Position</div>
      <div style="font-size: 0.9em; margin-top: 10px;">
        Lat: <span id="lat">--</span><br>
        Lon: <span id="lon">--</span><br>
        Sats: <span id="sats">0</span>
      </div>
    </div>
    
    <div class="card">
      <div class="card-title">Distance to Target</div>
      <div class="card-value" id="distance">--</div>
      <div class="card-unit">meters</div>
    </div>
    
    <div class="card" style="grid-column: span 2;">
      <div class="card-title">System Controls</div>
      <div class="controls">
        <button class="btn btn-success" onclick="sendCommand('auto')">🤖 Auto Mode</button>
        <button class="btn btn-primary" onclick="sendCommand('manual')">🎮 Manual</button>
        <button class="btn btn-success" onclick="sendCommand('home')">🏠 Return Home</button>
        <button class="btn btn-danger" onclick="sendCommand('stop')">⛔ Emergency Stop</button>
      </div>
    </div>
  </div>

  <script>
    function updateDashboard() {
      fetch('/api/telemetry')
        .then(r => r.json())
        .then(data => {
          document.getElementById('state').textContent = 
            ['INIT','MANUAL','AUTO_NAV','SEARCH','COLLECT','RTH','EMERGENCY','LOW_BAT'][data.state] || 'UNKNOWN';
          document.getElementById('battery').textContent = data.battery.toFixed(2);
          document.getElementById('debris').textContent = data.debris_count;
          document.getElementById('collected').textContent = data.debris_collected;
          document.getElementById('turbidity').textContent = data.turbidity.toFixed(1);
          document.getElementById('quality').textContent = data.water_quality.toFixed(0);
          document.getElementById('lat').textContent = data.lat.toFixed(6);
          document.getElementById('lon').textContent = data.lon.toFixed(6);
          document.getElementById('sats').textContent = data.satellites;
          document.getElementById('distance').textContent = data.distance_to_wp.toFixed(1);
          
          let batPercent = ((data.battery - 6.0) / 2.4) * 100;
          document.getElementById('bat-progress').style.width = batPercent + '%';
          
          let statusBadge = document.getElementById('status');
          if (data.state == 6) {
            statusBadge.className = 'status-badge status-error';
            statusBadge.textContent = 'EMERGENCY';
          } else if (data.state == 7) {
            statusBadge.className = 'status-badge status-warning';
            statusBadge.textContent = 'LOW BATTERY';
          } else {
            statusBadge.className = 'status-badge status-active';
            statusBadge.textContent = 'Active';
          }
        });
    }
    
    function sendCommand(cmd) {
      fetch('/api/command?cmd=' + cmd);
    }
    
    setInterval(updateDashboard, 500);
    updateDashboard();
  </script>
</body>
</html>
)rawliteral";
    server.send(200, "text/html", html);
  });
  
  // API endpoint for telemetry
  server.on("/api/telemetry", []() {
    StaticJsonDocument<512> doc;
    doc["state"] = current_state;
    doc["battery"] = telemetry.battery_voltage;
    doc["debris_count"] = telemetry.debris_count;
    doc["debris_collected"] = telemetry.debris_collected;
    doc["turbidity"] = telemetry.turbidity_ntu;
    doc["water_quality"] = telemetry.water_quality_score;
    doc["lat"] = gps_data.latitude;
    doc["lon"] = gps_data.longitude;
    doc["satellites"] = gps_data.satellites;
    doc["distance_to_wp"] = telemetry.distance_to_waypoint;
    doc["xte"] = telemetry.cross_track_error;
    doc["uptime"] = telemetry.uptime;
    doc["fps"] = system_fps;
    
    String json;
    serializeJson(doc, json);
    server.send(200, "application/json", json);
  });
  
  // Command endpoint
  server.on("/api/command", []() {
    if (server.hasArg("cmd")) {
      String cmd = server.arg("cmd");
      if (cmd == "stop") { emergencyStop(); }
      else if (cmd == "auto") { current_state = STATE_AUTO_SEARCH; }
      else if (cmd == "manual") { current_state = STATE_MANUAL; stopMotors(); }
      else if (cmd == "home") { current_state = STATE_RTH; }
      
      server.send(200, "text/plain", "OK");
    } else {
      server.send(400, "text/plain", "Missing cmd parameter");
    }
  });
  
  server.begin();
  
  // WebSocket for live video stream
  webSocket.begin();
  webSocket.onEvent(handleWebSocket);
}

void handleWebSocket(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_TEXT) {
    // Handle commands from web
    String cmd = String((char*)payload);
    if (cmd == "stream_on") {
      // Enable streaming
    }
  }
}

// ==================== SETUP FUNCTIONS ====================
void setupCamera() {
  Serial.print("📷 Camera... ");
  
  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer = LEDC_TIMER_0;
  config.pin_d0 = Y2_GPIO_NUM;
  config.pin_d1 = Y3_GPIO_NUM;
  config.pin_d2 = Y4_GPIO_NUM;
  config.pin_d3 = Y5_GPIO_NUM;
  config.pin_d4 = Y6_GPIO_NUM;
  config.pin_d5 = Y7_GPIO_NUM;
  config.pin_d6 = Y8_GPIO_NUM;
  config.pin_d7 = Y9_GPIO_NUM;
  config.pin_xclk = XCLK_GPIO_NUM;
  config.pin_pclk = PCLK_GPIO_NUM;
  config.pin_vsync = VSYNC_GPIO_NUM;
  config.pin_href = HREF_GPIO_NUM;
  config.pin_sscb_sda = SIOD_GPIO_NUM;
  config.pin_sscb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn = PWDN_GPIO_NUM;
  config.pin_reset = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_RGB565;
  config.frame_size = FRAMESIZE_QVGA;
  config.jpeg_quality = 12;
  config.fb_count = 2;
  
  if (esp_camera_init(&config) == ESP_OK) {
    Serial.println("✓");
  } else {
    Serial.println("✗ FAILED");
  }
}

void setupMotors() {
  Serial.print("⚙️  Motors... ");
  
  pinMode(MOTOR_LEFT_IN1, OUTPUT);
  pinMode(MOTOR_LEFT_IN2, OUTPUT);
  pinMode(MOTOR_RIGHT_IN1, OUTPUT);
  pinMode(MOTOR_RIGHT_IN2, OUTPUT);
  
  ledcSetup(0, 1000, 8);
  ledcSetup(1, 1000, 8);
  ledcAttachPin(MOTOR_LEFT_EN, 0);
  ledcAttachPin(MOTOR_RIGHT_EN, 1);
  
  stopMotors();
  Serial.println("✓");
}

void setupSensors() {
  Serial.print("🛰️  Sensors... ");
  
  // GPS
  #if ENABLE_GPS
  gpsSerial.begin(9600, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);
  #endif
  
  // IMU
  #if ENABLE_IMU
  Wire.begin(IMU_SDA_PIN, IMU_SCL_PIN);
  imu.initialize();
  if (!imu.testConnection()) {
    Serial.print("IMU FAIL ");
  }
  #endif
  
  // Ultrasonic
  #if ENABLE_OBSTACLE_AVOIDANCE
  pinMode(ULTRASONIC_L_TRIG, OUTPUT);
  pinMode(ULTRASONIC_L_ECHO, INPUT);
  pinMode(ULTRASONIC_R_TRIG, OUTPUT);
  pinMode(ULTRASONIC_R_ECHO, INPUT);
  #endif
  
  // Turbidity
  pinMode(TURBIDITY_LED, OUTPUT);
  pinMode(TURBIDITY_ADC, INPUT);
  
  // Battery
  pinMode(VOLTAGE_ADC, INPUT);
  
  Serial.println("✓");
}

void setupSDCard() {
  Serial.print("💾 SD Card... ");
  
  SPI.begin(SD_SCK_PIN, SD_MISO_PIN, SD_MOSI_PIN, SD_CS_PIN);
  
  if (SD.begin(SD_CS_PIN)) {
    Serial.println("✓");
    
    // Create header if file doesn't exist
    if (!SD.exists("/telemetry.csv")) {
      File f = SD.open("/telemetry.csv", FILE_WRITE);
      if (f) {
        f.println("timestamp,lat,lon,heading,battery,turbidity,debris,state");
        f.close();
      }
    }
  } else {
    Serial.println("✗");
  }
}

void setupOTA() {
  ArduinoOTA.setHostname("ganga-scavenger");
  ArduinoOTA.setPassword("IITKanpur2026");
  
  ArduinoOTA.onStart([]() {
    stopMotors();
    Serial.println("OTA Update Starting...");
  });
  
  ArduinoOTA.onEnd([]() {
    Serial.println("\nOTA Complete!");
  });
  
  ArduinoOTA.onError([](ota_error_t error) {
    Serial.printf("OTA Error[%u]: ", error);
  });
  
  ArduinoOTA.begin();
}

// ==================== UTILITY FUNCTIONS ====================
float calculateDistance(double lat1, double lon1, double lat2, double lon2) {
  // Haversine formula
  const float R = 6371000; // Earth radius in meters
  float dLat = (lat2 - lat1) * PI / 180.0;
  float dLon = (lon2 - lon1) * PI / 180.0;
  
  float a = sin(dLat/2) * sin(dLat/2) +
            cos(lat1 * PI / 180.0) * cos(lat2 * PI / 180.0) *
            sin(dLon/2) * sin(dLon/2);
  
  float c = 2 * atan2(sqrt(a), sqrt(1-a));
  return R * c;
}

float calculateBearing(double lat1, double lon1, double lat2, double lon2) {
  float dLon = (lon2 - lon1) * PI / 180.0;
  lat1 = lat1 * PI / 180.0;
  lat2 = lat2 * PI / 180.0;
  
  float y = sin(dLon) * cos(lat2);
  float x = cos(lat1) * sin(lat2) - sin(lat1) * cos(lat2) * cos(dLon);
  float bearing = atan2(y, x) * 180.0 / PI;
  
  return fmod(bearing + 360.0, 360.0);
}

float calculateCrossTrackError(double lat1, double lon1, double lat2, double lon2, 
                               double lat3, double lon3) {
  const float R = 6371000;
  
  float d13 = calculateDistance(lat1, lon1, lat3, lon3);
  float brg12 = calculateBearing(lat1, lon1, lat2, lon2) * PI / 180.0;
  float brg13 = calculateBearing(lat1, lon1, lat3, lon3) * PI / 180.0;
  
  return asin(sin(d13/R) * sin(brg13 - brg12)) * R;
}
