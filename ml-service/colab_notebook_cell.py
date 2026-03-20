# 1. INSTALL DEPENDENCIES (Run this in a separate cell first)
# !pip install flask pyngrok scikit-learn pymongo requests pandas

import threading
import time
import requests
import pandas as pd
from flask import Flask, request, jsonify
from pyngrok import ngrok
from sklearn.ensemble import IsolationForest
import numpy as np

# --- CONFIGURATION ---
# IMPORTANT: Get your free authtoken from https://dashboard.ngrok.com
NGROK_AUTH_TOKEN = "YOUR_NGROK_AUTH_TOKEN_HERE" 
NODE_BACKEND_URL = "https://your-render-app.onrender.com/api/webhook/ml-prediction"

ngrok.set_auth_token(NGROK_AUTH_TOKEN)

app = Flask(__name__)

# --- ML MODEL SETUP ---
# Initialize Isolation Forest for Anomaly Detection
model = IsolationForest(contamination=0.05, random_state=42)
is_trained = False

# Mock training data (In production, fetch this via PyMongo from Atlas)
def train_model():
    global model, is_trained
    print("Fetching historical data for training...")
    # Generating mock normal metrics (CPU, Memory, Latency)
    X_train = np.random.normal(loc=[40, 50, 200], scale=[10, 15, 50], size=(1000, 3))
    model.fit(X_train)
    is_trained = True
    print("✅ Model trained successfully on historical data.")

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "model_trained": is_trained})

@app.route('/predict', methods=['POST'])
def predict():
    if not is_trained:
        return jsonify({"error": "Model not trained yet"}), 400
    
    data = request.json
    try:
        # Extract features: CPU, Memory, Latency
        features = np.array([[data['cpu'], data['memory'], data['latency']]])
        
        # Predict: 1 for normal, -1 for anomaly
        prediction = model.predict(features)[0]
        score = model.decision_function(features)[0] # Confidence score
        
        is_anomaly = bool(prediction == -1)
        
        result = {
            "timestamp": data.get('timestamp', time.time()),
            "predictedFailure": is_anomaly,
            "confidence": float(abs(score)), # Normalized for frontend
            "metrics": data
        }
        
        # If anomaly detected, send webhook to Node.js backend
        if is_anomaly:
            try:
                requests.post(NODE_BACKEND_URL, json=result)
            except Exception as e:
                print(f"Failed to send webhook to Node backend: {e}")

        return jsonify(result)

    except KeyError as e:
        return jsonify({"error": f"Missing metric data: {str(e)}"}), 400

# --- SERVER STARTUP ---
def run_flask():
    app.run(port=5000, use_reloader=False)

# Train the model initially
train_model()

# Start Flask in a background thread so Colab doesn't block
thread = threading.Thread(target=run_flask)
thread.start()

# Open ngrok tunnel
public_url = ngrok.connect(5000).public_url
print(f"\n🚀 ML Service API is live at: {public_url}")
print(f"Update your Node.js backend to point to this URL for predictions.")