from flask import Flask, request, jsonify
from flask_socketio import SocketIO, emit
from flask_cors import CORS
import threading
import time
import random
from datetime import datetime
from simulator import Simulator
simulator = Simulator()


app = Flask(__name__)
app.config['SECRET_KEY'] = 'drone_battery_secret_key'
socketio = SocketIO(app, cors_allowed_origins="*")
CORS(app)

class DroneSimulator:
    def __init__(self):
        self.is_running = False
        self.battery_level = 100.0
        self.optimization_mode = 'without_cnn'

    def update(self):
        if not self.is_running:
            return

        base_drain = 0.05
        if self.optimization_mode == 'with_cnn':
            base_drain *= 0.75

        self.battery_level -= base_drain
        if self.battery_level < 0:
            self.battery_level = 0

        return {
            "battery_level": round(self.battery_level, 2),
            "optimization_mode": self.optimization_mode,
            "timestamp": datetime.now().isoformat()
        }

simulator = DroneSimulator()

def monitor():
    while True:
        if simulator.is_running:
            data = simulator.update()
            socketio.emit('battery_update', data)
        time.sleep(1)

@app.route('/')
def index():
    return jsonify({"message": "Drone Battery Optimization API", "status": "active"})

@app.route('/api/start_monitoring', methods=['POST'])
def start_monitoring():
    data = request.json
    optimizer = data.get('mode', 'without_cnn')
    simulator.optimization_mode = optimizer
    simulator.is_running = True
    return jsonify({"status": "success", "mode": optimizer})

@app.route('/api/stop_monitoring', methods=['POST'])
def stop_monitoring():
    simulator.is_running = False
    return jsonify({"status": "success"})

@app.route('/api/status')
def get_status():
    return jsonify(simulator.update() if simulator.is_running else {
        "battery_level": simulator.battery_level,
        "optimization_mode": simulator.optimization_mode,
        "timestamp": datetime.now().isoformat()
    })

@socketio.on('connect')
def handle_connect():
    print("Client connected")
    emit('connection_response', {'data': 'Connected to server'})

@socketio.on('disconnect')
def handle_disconnect():
    print("Client disconnected")

if __name__ == '__main__':
    monitor_thread = threading.Thread(target=monitor)
    monitor_thread.daemon = True
    monitor_thread.start()
    
    socketio.run(app, host='0.0.0.0', port=5000)
