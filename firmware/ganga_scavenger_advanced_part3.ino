
// ==================== BACKEND COMMUNICATION ====================
void pushTelemetry() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(backend_server_url);
    http.addHeader("Content-Type", "application/json");
    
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
    doc["velocity"] = gps_data.speed;
    doc["heading"] = imu_data.heading;
    doc["mode"] = "REAL_BOAT"; // Identify source
    
    String json;
    serializeJson(doc, json);
    
    int httpResponseCode = http.POST(json);
    http.end();
  }
}

void pollBackendCommands() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    // Construct polling URL (assuming same host as push)
    String poll_url = String(backend_server_url);
    poll_url.replace("/telemetry", "/boat/poll");
    
    http.begin(poll_url);
    int httpCode = http.GET();
    
    if (httpCode > 0) {
      String payload = http.getString();
      StaticJsonDocument<200> doc;
      deserializeJson(doc, payload);
      const char* cmd = doc["command"];
      
      if (strcmp(cmd, "NONE") != 0) {
        Serial.printf("📥 Received Backend Command: %s\n", cmd);
        if (strcmp(cmd, "auto") == 0) current_state = STATE_AUTO_SEARCH;
        else if (strcmp(cmd, "manual") == 0) { current_state = STATE_MANUAL; stopMotors(); }
        else if (strcmp(cmd, "home") == 0) current_state = STATE_RTH;
        else if (strcmp(cmd, "stop") == 0) emergencyStop();
      }
    }
    http.end();
  }
}
