from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from model import train_and_forecast

app  = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = 'data'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route('/upload', methods=['POST'])
def upload():
    file = request.files.get('file')
    if file is None or not file.filename:
        return jsonify({'error': 'Missing file in request'}), 400
    path = os.path.join(UPLOAD_FOLDER, file.filename)
    file.save(path)
    return jsonify({'message': 'File uploaded', 'filename': file.filename})

@app.route('/forecast', methods=['GET'])
def forecast():
    filename = request.args.get('filename')
    if not filename:
        return jsonify({'error': 'filename query parameter is required'}), 400

    try:
        steps = int(request.args.get('steps', 10))
    except ValueError:
        return jsonify({'error': 'steps must be an integer'}), 400

    if steps <= 0:
        return jsonify({'error': 'steps must be greater than 0'}), 400

    path     = os.path.join(UPLOAD_FOLDER, filename)
    if not os.path.exists(path):
        return jsonify({'error': f'File not found: {filename}'}), 404

    try:
        result = train_and_forecast(path, steps=steps)
    except Exception as e:
        return jsonify({'error': f'Forecast failed: {str(e)}'}), 500

    return jsonify(result)

@app.route('/retrain', methods=['POST'])
def retrain():
    payload = request.get_json(silent=True) or {}
    filename = payload.get('filename')
    if not filename:
        return jsonify({'error': 'filename is required in JSON body'}), 400

    path     = os.path.join(UPLOAD_FOLDER, filename)
    if not os.path.exists(path):
        return jsonify({'error': f'File not found: {filename}'}), 404

    try:
        train_and_forecast(path)
    except Exception as e:
        return jsonify({'error': f'Retrain failed: {str(e)}'}), 500

    return jsonify({'message': 'Model retrained successfully'})

if __name__ == '__main__':
    try:
        from scheduler import start_scheduler
        start_scheduler()
    except ModuleNotFoundError as e:
        print(f"Scheduler disabled: {e}")

    app.run(debug=True, port=5000)