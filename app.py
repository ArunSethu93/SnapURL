from flask import Flask, request, jsonify, redirect
from flask_cors import CORS
import random
import string
import validators

app = Flask(__name__)
CORS(app)

from database import Database
db = Database()

def generate_short_code():
    return ''.join(random.choices(string.ascii_letters + string.digits, k=6))

@app.route('/api/shorten', methods=['POST'])
def shorten_url():
    try:
        data = request.get_json()
        original_url = data.get('url', '').strip()
        
        if not original_url:
            return jsonify({'error': 'URL is required'}), 400
        
        if not validators.url(original_url):
            return jsonify({'error': 'Invalid URL format'}), 400
        
        short_code = generate_short_code()
        db.save_url(short_code, original_url)
        
        return jsonify({
            'short_url': f'http://localhost:5000/{short_code}',
            'short_code': short_code,
            'original_url': original_url
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/<short_code>')
def redirect_url(short_code):
    url_data = db.get_url(short_code)
    
    if not url_data:
        return jsonify({'error': 'URL not found'}), 404
    
    original_url, clicks = url_data
    
    # Record click
    db.increment_clicks(short_code)
    db.record_click(short_code)
    
    return redirect(original_url)

@app.route('/api/stats/<short_code>')
def get_stats(short_code):
    stats = db.get_stats(short_code)
    
    if not stats:
        return jsonify({'error': 'URL not found'}), 404
    
    return jsonify(stats)

@app.route('/api/recent')
def get_recent():
    recent = db.get_recent_urls()
    return jsonify([{
        'short_code': row[0],
        'original_url': row[1],
        'clicks': row[2],
        'created_at': row[3]
    } for row in recent])

if __name__ == '__main__':
    app.run(debug=True, port=5000)