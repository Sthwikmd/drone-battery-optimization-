import random

class Simulator:
    def __init__(self):
        self.battery_level = 100.0
        self.is_running = False
        self.optimization_mode = "without_cnn"

    def update(self):
        if self.optimization_mode == "cnn":
            self.battery_level -= random.uniform(0.6, 1.0)
        else:
            self.battery_level -= random.uniform(1.0, 1.5)
        self.battery_level = max(self.battery_level, 0)
        return {
            'battery_level': round(self.battery_level, 2),
            'optimization_mode': self.optimization_mode
        }

if __name__ == "__main__":
    sim = Simulator()
    while sim.battery_level > 0:
        mode = input("Enter optimization mode (cnn/without_cnn): ").strip()
        if mode not in ["cnn", "without_cnn"]:
            print("Invalid mode. Please enter 'cnn' or 'without_cnn'.")
            continue
        sim.optimization_mode = mode
        result = sim.update()
        print(result)
