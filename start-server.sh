#!/bin/bash
# Quick start script for testing the diary sentiment analysis web app

echo "🚀 Starting Diary Sentiment Analysis Web Server..."
echo ""
echo "📱 Access URLs:"
echo "   Desktop: http://localhost:8000"
echo "   Mobile:  http://$(hostname -I | awk '{print $1}'):8000"
echo ""
echo "💡 Mobile Testing Tips:"
echo "   - Pinch to zoom in/out"
echo "   - Drag to pan"
echo "   - Double-tap to reset zoom"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

cd "$(dirname "$0")"
python3 -m http.server 8000
