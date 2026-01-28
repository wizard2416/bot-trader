# Titan X - Gold Scalper Backend

Python Flask backend for the Titan X Gold Scalper AI analysis tool.

## Features

- Proxies requests to Google Gemini 1.5 Pro API
- CORS enabled for web frontend access
- Image analysis for XAUUSD/XAGUSD scalping strategies

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The server will start on `http://localhost:5000`

### Deploy to Render (Free)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

1. Click the button above
2. Connect your GitHub account
3. The backend deploys automatically
4. Copy the deployed URL (e.g., `https://titan-x-backend.onrender.com`)

### Deploy to Railway (Free)

1. Go to [Railway](https://railway.app)
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your repo with this backend
4. Railway auto-detects Python and deploys

## API Endpoints

### Health Check
```
GET /health
```

Response:
```json
{
  "status": "healthy",
  "service": "Titan X - Gold Scalper API"
}
```

### Analyze Chart
```
POST /analyze
```

Request body:
```json
{
  "image": "base64_encoded_image_string",
  "mimeType": "image/png",
  "asset": "XAUUSD",
  "timeframe": "M1"
}
```

Response:
```json
{
  "success": true,
  "analysis": "📊 **Trend (Short Term):** ..."
}
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `GEMINI_API_KEY` | Google Gemini API key | (provided) |
| `PORT` | Server port | 5000 |

## Files

- `app.py` - Main Flask application
- `requirements.txt` - Python dependencies
- `render.yaml` - Render deployment config
- `railway.json` - Railway deployment config
- `Procfile` - Process file for deployment
- `runtime.txt` - Python version specification
