import os
import glob
import pandas as pd
import numpy as np
import warnings
warnings.filterwarnings('ignore')

from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from tensorflow.keras import layers, models, callbacks

class CNNBatteryOptimizer:
    def __init__(self):
        self.model = None
        self.scaler = StandardScaler()
        self.sequence_length = 10  # Number of timesteps per sequence

    # ✅ Define CNN + LSTM architecture
    def create_cnn_lstm_model(self, input_shape):
        model = models.Sequential([
            layers.Conv1D(64, kernel_size=3, activation='relu', input_shape=input_shape),
            layers.BatchNormalization(),
            layers.Conv1D(32, kernel_size=3, activation='relu'),
            layers.MaxPooling1D(pool_size=2),
            layers.Dropout(0.2),

            layers.LSTM(50, return_sequences=True),
            layers.LSTM(25),
            layers.Dropout(0.3),

            layers.Dense(64, activation='relu'),
            layers.BatchNormalization(),
            layers.Dense(32, activation='relu'),
            layers.Dropout(0.2),

            layers.Dense(1, activation='linear')  # Regression output
        ])

        model.compile(optimizer='adam', loss='mse', metrics=['mae', 'mape'])
        return model

    # ✅ Prepare sequential data for LSTM
    def prepare_sequence_data(self, X, y):
        X_sequences, y_sequences = [], []
        for i in range(self.sequence_length, len(X)):
            X_sequences.append(X[i-self.sequence_length:i])
            y_sequences.append(y[i])
        return np.array(X_sequences), np.array(y_sequences)

    # ✅ Train model using CSV dataset
    def train_model(self):
        print("📂 Loading dataset from 'raw/' folder...")

        # Load all CSV files from raw folder
        data_path = os.path.join("raw", "*.csv")
        files = glob.glob(data_path)
        if not files:
            raise FileNotFoundError("❌ No CSV files found in 'raw/' folder. Please add dataset files.")

        # Merge all CSV files
        df_list = [pd.read_csv(f) for f in files]
        data = pd.concat(df_list, ignore_index=True)
        print(f"✅ Loaded {len(data)} rows from {len(files)} files")

        # Drop timestamp or non-numeric columns
        for col in data.columns:
            if not np.issubdtype(data[col].dtype, np.number):
                data = data.drop(columns=[col])
                print(f"⚠️ Dropped non-numeric column: {col}")

        # ⚙️ Define target column (change this if needed)
        target_col = "state_of_charge"  # Example target column
        if target_col not in data.columns:
            # Automatically use last column if target not found
            target_col = data.columns[-1]
            print(f"⚠️ 'state_of_charge' not found. Using last column '{target_col}' as target.")

        # Separate features and target
        X = data.drop(columns=[target_col]).values
        y = data[target_col].values

        print("🔄 Scaling features...")
        X_scaled = self.scaler.fit_transform(X)

        print("🔄 Preparing sequences...")
        X_seq, y_seq = self.prepare_sequence_data(X_scaled, y)

        # Split dataset
        X_train, X_test, y_train, y_test = train_test_split(
            X_seq, y_seq, test_size=0.2, random_state=42
        )

        print("🧠 Building CNN-LSTM model...")
        self.model = self.create_cnn_lstm_model((self.sequence_length, X_seq.shape[2]))

        early_stopping = callbacks.EarlyStopping(
            monitor='val_loss', patience=10, restore_best_weights=True
        )
        reduce_lr = callbacks.ReduceLROnPlateau(
            monitor='val_loss', factor=0.5, patience=5, min_lr=1e-6
        )

        print("🚀 Training model on dataset...")
        history = self.model.fit(
            X_train, y_train,
            validation_data=(X_test, y_test),
            epochs=50,
            batch_size=32,
            callbacks=[early_stopping, reduce_lr],
            verbose=1
        )

        # Evaluate
        test_loss, test_mae, test_mape = self.model.evaluate(X_test, y_test, verbose=0)
        print("\n✅ Model training complete!")
        print(f"📊 Test Loss: {test_loss:.4f}")
        print(f"📊 Test MAE: {test_mae:.4f}")
        print(f"📊 Test MAPE: {test_mape:.2f}%")

        # Save model
        self.model.save("cnn_battery_model.h5")
        print("💾 Model saved as cnn_battery_model.h5")

        return history

    # ✅ Predict using trained model
    def predict_consumption(self, flight_data):
        if self.model is None:
            raise ValueError("❌ Model not trained. Call train_model() first.")

        if len(flight_data) < self.sequence_length:
            flight_data = [flight_data[-1]] * self.sequence_length

        data = np.array(flight_data[-self.sequence_length:])
        data_scaled = self.scaler.transform(data)
        data_reshaped = data_scaled.reshape(1, self.sequence_length, -1)
        prediction = self.model.predict(data_reshaped, verbose=0)[0][0]
        return max(0.1, float(prediction))

# ✅ Run this script directly
if __name__ == "__main__":
    print("🚁 CNN Battery Optimizer for Drones")
    print("=" * 60)
    optimizer = CNNBatteryOptimizer()

    # Train on dataset
    history = optimizer.train_model()

    # Example test input (dummy values)
    test_conditions = [11.2, 2.3, 28.5, 150, 1300, 0.5, 3.2, 95, 250, 1.2, 48]
    predicted = optimizer.predict_consumption([test_conditions] * 10)
    print(f"\n🔮 Predicted Power Consumption: {predicted:.2f}W")
    print("✅ CNN Battery Optimizer Ready!")
