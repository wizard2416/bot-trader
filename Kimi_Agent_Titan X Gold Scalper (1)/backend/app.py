"""
Titan X - Gold Scalper Backend
Flask API proxy for Gemini 1.5 Pro analysis
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Gemini API Configuration
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', 'AIzaSyCnNAQZa1XSeeM3KCKvwwf1RTTEvTUgUvg')
GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent'

# Analysis Prompt Template
ANALYSIS_PROMPT = """Act as a Senior Scalper specializing in M1 High-Frequency Trading.

STRATEGY RULES (Strict Adherence):
1. **London Breakout:** Look for volatility expansion and heavy displacement.
2. **Smart Money Concepts (SMC):**
   - Prioritize **Liquidity Sweeps** (Stops taken out).
   - Look for **Fair Value Gaps (FVG)** created immediately after a sweep.
   - Look for **Order Blocks** at the origin of the move.

CONTEXT:
- The user is trading {asset} on the {timeframe} timeframe.
- If the image is unclear or shows no setup, say "NO TRADE".

OUTPUT FORMAT (Strict Adherence):
Respond in this EXACT structure:

📊 **Trend (Short Term):** [Bullish Momentum / Bearish Momentum / Chop]
👁️ **M1 Setup:** [e.g., Liquidity Sweep + FVG, London Breakout, Wick Rejection]
🎯 **Signal:** [SCALP BUY / SCALP SELL / NO TRADE]
🛑 **Tight Stop Loss:** [Specific Price Level - Tight, just beyond the sweep wick]
✅ **Quick Take Profit:** [Specific Price Level - Nearest opposing liquidity]
📝 **Reasoning:** [Very brief reason focused on momentum and SMC]

Disclaimer: High-risk scalping analysis. Not financial advice."""


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'service': 'Titan X - Gold Scalper API'})


@app.route('/analyze', methods=['POST'])
def analyze_chart():
    """
    Analyze chart image using Gemini 1.5 Pro
    
    Request body:
    {
        "image": "base64_encoded_image_string",
        "mimeType": "image/png",
        "asset": "XAUUSD",
        "timeframe": "M1"
    }
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        image_base64 = data.get('image')
        mime_type = data.get('mimeType', 'image/png')
        asset = data.get('asset', 'XAUUSD')
        timeframe = data.get('timeframe', 'M1')
        
        if not image_base64:
            return jsonify({'error': 'No image provided'}), 400
        
        # Format the prompt
        formatted_prompt = ANALYSIS_PROMPT.format(asset=asset, timeframe=timeframe)
        
        # Prepare Gemini API request
        payload = {
            'contents': [
                {
                    'parts': [
                        {'text': formatted_prompt},
                        {
                            'inlineData': {
                                'mimeType': mime_type,
                                'data': image_base64
                            }
                        }
                    ]
                }
            ],
            'generationConfig': {
                'temperature': 0.2,
                'maxOutputTokens': 1024
            }
        }
        
        # Call Gemini API
        response = requests.post(
            f'{GEMINI_API_URL}?key={GEMINI_API_KEY}',
            json=payload,
            headers={'Content-Type': 'application/json'},
            timeout=60
        )
        
        if not response.ok:
            error_data = response.json()
            return jsonify({
                'error': 'Gemini API error',
                'details': error_data
            }), response.status_code
        
        result = response.json()
        analysis_text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        
        return jsonify({
            'success': True,
            'analysis': analysis_text
        })
        
    except Exception as e:
        return jsonify({
            'error': 'Internal server error',
            'message': str(e)
        }), 500


@app.route('/', methods=['GET'])
def index():
    """Root endpoint"""
    return jsonify({
        'name': 'Titan X - Gold Scalper API',
        'version': '1.0.0',
        'endpoints': {
            'health': '/health',
            'analyze': '/analyze (POST)'
        }
    })


if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
