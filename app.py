import os
import json
import numpy as np
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ARTIFACT_PATH = os.path.join(BASE_DIR, "model", "knn_artifact.json")

with open(ARTIFACT_PATH, "r", encoding="utf-8") as f:
    ARTIFACT = json.load(f)

MEAN = np.array(ARTIFACT["scaler"]["mean"], dtype=np.float64)
SCALE = np.array(ARTIFACT["scaler"]["scale"], dtype=np.float64)
X_TRAIN_SCALED = np.array(ARTIFACT["X_train_scaled"], dtype=np.float64)
X_TRAIN_RAW = np.array(ARTIFACT["X_train_raw"], dtype=np.float64)
Y_TRAIN = np.array(ARTIFACT["y_train"], dtype=np.int64)
CLASS_NAMES = ARTIFACT["class_names"]
FEATURE_COLS = ARTIFACT["feature_columns"]
OPTIMAL_K = int(ARTIFACT["metadata"]["optimal_k"])


def run_knn_inference(features_list, k_override=None):
    k = int(k_override) if k_override is not None else OPTIMAL_K
    k = max(1, min(40, k))

    raw_vec = np.array(features_list, dtype=np.float64)
    scaled_vec = (raw_vec - MEAN) / SCALE

    # Euclidean distance across all training instances
    diffs = X_TRAIN_SCALED - scaled_vec
    distances = np.sqrt(np.sum(diffs ** 2, axis=1))

    nearest_indices = np.argsort(distances)[:k]
    nearest_labels = Y_TRAIN[nearest_indices]
    nearest_distances = distances[nearest_indices]

    # Majority voting & probability distribution
    counts = np.bincount(nearest_labels, minlength=len(CLASS_NAMES))
    predicted_class = int(np.argmax(counts))
    probabilities = {
        CLASS_NAMES[i]: round(float(counts[i] / k) * 100, 2)
        for i in range(len(CLASS_NAMES))
    }

    neighbors = []
    for rank, idx in enumerate(nearest_indices):
        neighbors.append({
            "rank": rank + 1,
            "train_id": int(idx) + 1,
            "distance": round(float(nearest_distances[rank]), 4),
            "label": CLASS_NAMES[int(Y_TRAIN[idx])],
            "class_id": int(Y_TRAIN[idx]),
            "radius": round(float(X_TRAIN_RAW[idx][0]), 3),
            "mass": round(float(X_TRAIN_RAW[idx][1]), 3),
            "temp": round(float(X_TRAIN_RAW[idx][2]), 1),
            "insolation": round(float(X_TRAIN_RAW[idx][3]), 3),
            "esi": round(float(X_TRAIN_RAW[idx][8]), 3)
        })

    return {
        "predicted_class": predicted_class,
        "predicted_label": CLASS_NAMES[predicted_class],
        "k_used": k,
        "confidence": probabilities[CLASS_NAMES[predicted_class]],
        "probabilities": probabilities,
        "scaled_vector": [round(float(v), 4) for v in scaled_vec],
        "neighbors": neighbors
    }


@app.route("/")
def index():
    return render_template("index.html", artifact=ARTIFACT)


@app.route("/api/metadata", methods=["GET"])
def api_metadata():
    return jsonify({
        "metadata": ARTIFACT["metadata"],
        "evaluation": ARTIFACT["evaluation"],
        "feature_columns": ARTIFACT["feature_columns"],
        "feature_labels": ARTIFACT["feature_labels"],
        "feature_ranges": ARTIFACT["feature_ranges"],
        "class_names": ARTIFACT["class_names"],
        "dummy_simulations": ARTIFACT["dummy_simulations"],
        "sample_dataset": ARTIFACT["sample_dataset"]
    })


@app.route("/api/predict", methods=["POST"])
def api_predict():
    try:
        payload = request.get_json(force=True)
        features = [float(payload.get(col, 0.0)) for col in FEATURE_COLS]
        k_val = payload.get("k", OPTIMAL_K)
        result = run_knn_inference(features, k_override=k_val)
        return jsonify({"status": "success", "result": result})
    except Exception as exc:
        return jsonify({"status": "error", "message": str(exc)}), 400


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
