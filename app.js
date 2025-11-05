// Application Data
const appData = {
  currentBattery: 75,
  drainageRate: 85,
  flightDuration: 1420,
  remainingTime: 890,
  voltage: 14.2,
  current: 2.8,
  location: {lat: 37.7749, lng: -122.4194, altitude: 120},
  temperature: 32,
  signalStrength: 87,
  historicalData: [
    {time: "00:00", withoutCNN: 100, withCNN: 100},
    {time: "05:00", withoutCNN: 85, withCNN: 90},
    {time: "10:00", withoutCNN: 68, withCNN: 78},
    {time: "15:00", withoutCNN: 52, withCNN: 65},
    {time: "20:00", withoutCNN: 35, withCNN: 51},
    {time: "25:00", withoutCNN: 18, withCNN: 38}
  ],
  optimizationMetrics: [
    {metric: "Flight Time Extension", withoutCNN: "25 min", withCNN: "38 min", improvement: "+52%"},
    {metric: "Power Efficiency", withoutCNN: "2.1 mAh/km", withCNN: "1.6 mAh/km", improvement: "+24%"},
    {metric: "Battery Life", withoutCNN: "450 cycles", withCNN: "580 cycles", improvement: "+29%"},
    {metric: "Thermal Management", withoutCNN: "Good", withCNN: "Excellent", improvement: "+18%"}
  ],
  telemetryData: {
    gpsAccuracy: 3.2,
    satellites: 12,
    speed: 15.3,
    heading: 245,
    vibration: "Low"
  }
};

// Application State
let isMonitoring = false;
let currentOptimizationMode = 'without-cnn';
let batteryChart = null;
let efficiencyChart = null;
let updateInterval = null;

// DOM Elements
const elements = {
  batteryPercent: document.getElementById('batteryPercent'),
  batteryGauge: document.getElementById('batteryGauge'),
  voltage: document.getElementById('voltage'),
  current: document.getElementById('current'),
  drainRate: document.getElementById('drainRate'),
  flightDuration: document.getElementById('flightDuration'),
  remainingTime: document.getElementById('remainingTime'),
  temperature: document.getElementById('temperature'),
  latitude: document.getElementById('latitude'),
  longitude: document.getElementById('longitude'),
  altitude: document.getElementById('altitude'),
  speed: document.getElementById('speed'),
  heading: document.getElementById('heading'),
  signalStrength: document.getElementById('signalStrength'),
  gpsAccuracy: document.getElementById('gpsAccuracy'),
  satellites: document.getElementById('satellites'),
  vibration: document.getElementById('vibration'),
  currentTime: document.getElementById('currentTime'),
  connectionStatus: document.getElementById('connectionStatus'),
  startMonitoring: document.getElementById('startMonitoring'),
  stopMonitoring: document.getElementById('stopMonitoring'),
  returnToBase: document.getElementById('returnToBase'),
  emergencyLanding: document.getElementById('emergencyLanding'),
  metricsTableBody: document.getElementById('metricsTableBody')
};

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', function() {
  initializeDashboard();
  setupEventListeners();
  updateTimestamp();
  setInterval(updateTimestamp, 1000);
});

function initializeDashboard() {
  updateBatteryDisplay();
  updateFlightInfo();
  updateLocationDisplay();
  updateTelemetryDisplay();
  initializeCharts();
  populateMetricsTable();
}

function setupEventListeners() {
  // Control Panel Buttons
  elements.startMonitoring.addEventListener('click', startMonitoring);
  elements.stopMonitoring.addEventListener('click', stopMonitoring);
  elements.returnToBase.addEventListener('click', returnToBase);
  elements.emergencyLanding.addEventListener('click', emergencyLanding);

  // Algorithm Toggle Buttons
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentOptimizationMode = this.dataset.mode;
      updateOptimizationMode();
    });
  });

  // Tab Navigation
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const tabId = this.dataset.tab;
      switchTab(tabId);
    });
  });
}

function updateBatteryDisplay() {
  // Fix floating-point precision issues by rounding to 1 decimal place
  const battery = Math.round(appData.currentBattery * 10) / 10;
  elements.batteryPercent.textContent = `${Math.round(battery)}%`;
  
  // Update battery gauge
  const circumference = 2 * Math.PI * 90;
  const offset = circumference - (battery / 100) * circumference;
  elements.batteryGauge.style.strokeDashoffset = offset;
  
  // Change color based on battery level
  if (battery > 50) {
    elements.batteryGauge.style.stroke = 'var(--color-success)';
  } else if (battery > 20) {
    elements.batteryGauge.style.stroke = 'var(--color-warning)';
  } else {
    elements.batteryGauge.style.stroke = 'var(--color-error)';
  }

  elements.voltage.textContent = `${appData.voltage}V`;
  elements.current.textContent = `${appData.current}A`;
  elements.drainRate.textContent = `${appData.drainageRate} mAh/min`;
}

function updateFlightInfo() {
  elements.flightDuration.textContent = formatTime(appData.flightDuration);
  elements.remainingTime.textContent = formatTime(appData.remainingTime);
  elements.temperature.textContent = `${appData.temperature}°C`;
}

function updateLocationDisplay() {
  elements.latitude.textContent = `${appData.location.lat.toFixed(4)}°`;
  elements.longitude.textContent = `${appData.location.lng.toFixed(4)}°`;
  elements.altitude.textContent = `${appData.location.altitude}m`;
  elements.speed.textContent = `${appData.telemetryData.speed} m/s`;
  elements.heading.textContent = `${appData.telemetryData.heading}°`;
  elements.signalStrength.textContent = `${appData.signalStrength}%`;
}

function updateTelemetryDisplay() {
  elements.gpsAccuracy.textContent = `${appData.telemetryData.gpsAccuracy}m`;
  elements.satellites.textContent = appData.telemetryData.satellites;
  elements.vibration.textContent = appData.telemetryData.vibration;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function updateTimestamp() {
  const now = new Date();
  elements.currentTime.textContent = now.toLocaleTimeString();
}

function initializeCharts() {
  initializeBatteryChart();
  initializeEfficiencyChart();
}

function initializeBatteryChart() {
  const ctx = document.getElementById('batteryChart').getContext('2d');
  batteryChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: appData.historicalData.map(d => d.time),
      datasets: [
        {
          label: 'Without CNN',
          data: appData.historicalData.map(d => d.withoutCNN),
          borderColor: '#B4413C',
          backgroundColor: 'rgba(180, 65, 60, 0.1)',
          tension: 0.4,
          fill: true
        },
        {
          label: 'With CNN',
          data: appData.historicalData.map(d => d.withCNN),
          borderColor: '#1FB8CD',
          backgroundColor: 'rgba(31, 184, 205, 0.1)',
          tension: 0.4,
          fill: true
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: {
            color: 'var(--color-text)'
          }
        }
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(var(--color-border), 0.1)'
          },
          ticks: {
            color: 'var(--color-text-secondary)'
          }
        },
        y: {
          beginAtZero: true,
          max: 100,
          grid: {
            color: 'rgba(var(--color-border), 0.1)'
          },
          ticks: {
            color: 'var(--color-text-secondary)',
            callback: function(value) {
              return value + '%';
            }
          }
        }
      }
    }
  });
}

function initializeEfficiencyChart() {
  const ctx = document.getElementById('efficiencyChart').getContext('2d');
  const efficiencyData = [2.1, 1.9, 1.7, 1.8, 1.6, 1.5, 1.6];
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  
  efficiencyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Power Efficiency (mAh/km)',
        data: efficiencyData,
        backgroundColor: [
          '#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', 
          '#5D878F', '#DB4545', '#D2BA4C'
        ],
        borderColor: [
          '#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', 
          '#5D878F', '#DB4545', '#D2BA4C'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(var(--color-border), 0.1)'
          },
          ticks: {
            color: 'var(--color-text-secondary)'
          }
        },
        y: {
          beginAtZero: true,
          grid: {
            color: 'rgba(var(--color-border), 0.1)'
          },
          ticks: {
            color: 'var(--color-text-secondary)',
            callback: function(value) {
              return value + ' mAh/km';
            }
          }
        }
      }
    }
  });
}

function populateMetricsTable() {
  elements.metricsTableBody.innerHTML = '';
  appData.optimizationMetrics.forEach(metric => {
    const row = document.createElement('div');
    row.className = 'metrics-row';
    row.innerHTML = `
      <div class="metric-name">${metric.metric}</div>
      <div class="metric-value">${metric.withoutCNN}</div>
      <div class="metric-value">${metric.withCNN}</div>
      <div class="metric-improvement">${metric.improvement}</div>
    `;
    elements.metricsTableBody.appendChild(row);
  });
}

function startMonitoring() {
  isMonitoring = true;
  elements.connectionStatus.textContent = 'Monitoring';
  elements.connectionStatus.className = 'status status--success';
  elements.startMonitoring.disabled = true;
  elements.stopMonitoring.disabled = false;
  
  // Start real-time updates
  updateInterval = setInterval(simulateRealTimeData, 2000);
  
  showNotification('Monitoring started', 'success');
}

function stopMonitoring() {
  isMonitoring = false;
  elements.connectionStatus.textContent = 'Standby';
  elements.connectionStatus.className = 'status status--info';
  elements.startMonitoring.disabled = false;
  elements.stopMonitoring.disabled = true;
  
  // Stop real-time updates
  if (updateInterval) {
    clearInterval(updateInterval);
  }
  
  showNotification('Monitoring stopped', 'info');
}

function returnToBase() {
  showNotification('Return to base initiated', 'warning');
  // Simulate return to base behavior
  setTimeout(() => {
    showNotification('Drone returning to base', 'info');
  }, 1000);
}

function emergencyLanding() {
  // Show custom confirmation modal instead of browser confirm
  showEmergencyConfirmation();
}

function showEmergencyConfirmation() {
  const modal = document.createElement('div');
  modal.className = 'emergency-modal';
  modal.innerHTML = `
    <div class="modal-backdrop"></div>
    <div class="modal-content">
      <div class="modal-header">
        <h3>⚠️ Emergency Landing Confirmation</h3>
      </div>
      <div class="modal-body">
        <p>Are you sure you want to initiate emergency landing?</p>
        <p><strong>This action cannot be undone and will immediately land the drone.</strong></p>
      </div>
      <div class="modal-footer">
        <button class="btn btn--secondary" id="cancelEmergency">Cancel</button>
        <button class="btn" id="confirmEmergency" style="background: var(--color-error); color: white;">Emergency Land</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Add event listeners
  document.getElementById('cancelEmergency').addEventListener('click', () => {
    document.body.removeChild(modal);
  });
  
  document.getElementById('confirmEmergency').addEventListener('click', () => {
    document.body.removeChild(modal);
    executeEmergencyLanding();
  });
  
  // Close on backdrop click
  modal.querySelector('.modal-backdrop').addEventListener('click', () => {
    document.body.removeChild(modal);
  });
}

function executeEmergencyLanding() {
  isMonitoring = false;
  elements.connectionStatus.textContent = 'Emergency';
  elements.connectionStatus.className = 'status status--error';
  showNotification('EMERGENCY LANDING INITIATED', 'error');
  
  if (updateInterval) {
    clearInterval(updateInterval);
  }
  
  // Disable all control buttons
  elements.startMonitoring.disabled = true;
  elements.stopMonitoring.disabled = true;
  elements.returnToBase.disabled = true;
  elements.emergencyLanding.disabled = true;
}

function updateOptimizationMode() {
  const mode = currentOptimizationMode === 'with-cnn' ? 'CNN Optimization' : 'Standard Mode';
  showNotification(`Switched to ${mode}`, 'info');
}

function switchTab(tabId) {
  // Update tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
  
  // Update tab content
  document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
}

function simulateRealTimeData() {
  if (!isMonitoring) return;

  // Simulate battery drain with proper rounding to avoid floating-point precision issues
  const drainRate = currentOptimizationMode === 'with-cnn' ? 0.3 : 0.5;
  appData.currentBattery = Math.max(0, Math.round((appData.currentBattery - drainRate) * 10) / 10);
  
  // Simulate other data changes with proper rounding
  appData.voltage = parseFloat((14.2 + (Math.random() - 0.5) * 0.2).toFixed(1));
  appData.current = parseFloat((2.8 + (Math.random() - 0.5) * 0.4).toFixed(1));
  appData.temperature = Math.floor(32 + (Math.random() - 0.5) * 4);
  appData.flightDuration += 2;
  
  // Update remaining time based on current drain rate
  const remainingCapacity = appData.currentBattery;
  const currentDrainRate = appData.drainageRate;
  appData.remainingTime = Math.floor((remainingCapacity / currentDrainRate) * 60);
  
  // Simulate location changes (small movements) with proper rounding
  appData.location.lat = parseFloat((appData.location.lat + (Math.random() - 0.5) * 0.0001).toFixed(6));
  appData.location.lng = parseFloat((appData.location.lng + (Math.random() - 0.5) * 0.0001).toFixed(6));
  appData.location.altitude += Math.floor((Math.random() - 0.5) * 5);
  
  // Update telemetry with proper rounding
  appData.telemetryData.speed = parseFloat((15.3 + (Math.random() - 0.5) * 2).toFixed(1));
  appData.telemetryData.heading = (245 + Math.floor((Math.random() - 0.5) * 10)) % 360;
  appData.signalStrength = Math.max(70, Math.min(100, appData.signalStrength + Math.floor((Math.random() - 0.5) * 5)));

  // Update displays with animation
  updateDisplaysWithAnimation();
}

function updateDisplaysWithAnimation() {
  const elementsToUpdate = [
    elements.batteryPercent,
    elements.voltage,
    elements.current,
    elements.temperature,
    elements.flightDuration,
    elements.remainingTime,
    elements.latitude,
    elements.longitude,
    elements.altitude,
    elements.speed,
    elements.heading,
    elements.signalStrength
  ];

  elementsToUpdate.forEach(el => {
    if (el) el.classList.add('updating');
  });

  updateBatteryDisplay();
  updateFlightInfo();
  updateLocationDisplay();
  updateTelemetryDisplay();

  setTimeout(() => {
    elementsToUpdate.forEach(el => {
      if (el) el.classList.remove('updating');
    });
  }, 1000);
}

function showNotification(message, type) {
  const notification = document.createElement('div');
  notification.className = `status status--${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 1000;
    padding: var(--space-12) var(--space-16);
    border-radius: var(--radius-base);
    font-weight: var(--font-weight-medium);
    box-shadow: var(--shadow-lg);
    animation: slideIn 0.3s ease-out;
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease-in';
    setTimeout(() => {
      if (document.body.contains(notification)) {
        document.body.removeChild(notification);
      }
    }, 300);
  }, 3000);
}

// Add CSS animation styles and emergency modal styles
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
  
  .emergency-modal {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 2000;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .modal-backdrop {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(4px);
  }
  
  .modal-content {
    position: relative;
    background: var(--color-surface);
    border-radius: var(--radius-lg);
    border: 1px solid var(--color-border);
    box-shadow: var(--shadow-lg);
    max-width: 400px;
    width: 90%;
    animation: modalIn 0.3s ease-out;
  }
  
  .modal-header {
    padding: var(--space-20) var(--space-20) var(--space-12);
    border-bottom: 1px solid var(--color-border);
  }
  
  .modal-header h3 {
    margin: 0;
    color: var(--color-error);
    font-size: var(--font-size-lg);
  }
  
  .modal-body {
    padding: var(--space-20);
  }
  
  .modal-body p {
    margin: 0 0 var(--space-12) 0;
    color: var(--color-text);
  }
  
  .modal-body p:last-child {
    margin-bottom: 0;
  }
  
  .modal-footer {
    padding: var(--space-12) var(--space-20) var(--space-20);
    display: flex;
    gap: var(--space-12);
    justify-content: flex-end;
  }
  
  @keyframes modalIn {
    from { transform: scale(0.9); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }
`;
document.head.appendChild(style);