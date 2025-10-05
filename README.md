# Diary Sentiment Analysis

A privacy-first web application for analyzing sentiment in diary entries. All processing happens locally in your browser using WebGPU-accelerated AI models.

## Features

- 📁 **Simple Upload**: Drag and drop or select your diary JSON file
- 🔒 **Privacy First**: All analysis happens in your browser - your data never leaves your device
- 🚀 **WebGPU Powered**: Fast, client-side AI sentiment analysis using embedding models
- 📊 **Interactive Visualization**: Pinch-to-zoom, pan, and explore your sentiment timeline (Plotly.js)
- 📱 **Mobile Optimized**: Designed for mobile-first usage with smooth touch gestures
- ⚡ **GitHub Pages Ready**: Static site, no server required
- 🎯 **Python-Compatible**: Uses the same mathematical approach as the Python notebook

## How It Works

The web app replicates your Python sentiment analysis approach:

1. **Embedding Generation**: Uses multilingual sentence transformers (similar to EmbeddingGemma)
2. **Anchor-Based Similarity**: Computes cosine similarity to positive and negative anchor texts
3. **Sentiment Score**: `sentiment = mean(positive_similarities) - mean(negative_similarities)`
4. **Normalization**: Min-max scaling to [-1, 1] range: `(score - min) / (max - min) * 2 - 1`
5. **Daily Aggregation**: Groups entries by day and averages sentiment scores

This matches your Python code exactly:
```python
pos_mean = pos_sim.mean(axis=1)
neg_mean = neg_sim.mean(axis=1)
sent_raw = pos_mean - neg_mean
sent_norm = (sent_raw - min_s) / (max_s - min_s) * 2 - 1
```

## How to Use

1. Visit the website
2. Upload your `diary.json` file
3. Wait for the AI model to load and analyze your entries
4. Explore your sentiment timeline with interactive zoom/pan controls

## JSON Format

Your diary file should be a JSON array with entries like:

```json
[
  {
    "date": "2024-01-01T10:00:00Z",
    "heading": "New Year",
    "html": "<p>Today was a great day!</p>"
  }
]
```

## Technologies Used

- **Transformers.js**: Client-side AI using ONNX models
- **Plotly.js**: Interactive, mobile-optimized data visualization
- **Multilingual Sentence Transformers**: Paraphrase-multilingual-MiniLM-L12-v2 (browser-compatible alternative to EmbeddingGemma)
- **WebGPU/WASM**: Accelerated inference
- **Vanilla JavaScript**: No heavy frameworks

## Deployment to GitHub Pages

1. Fork or clone this repository
2. Go to repository Settings → Pages
3. Select "Deploy from branch"
4. Choose `main` branch and `/root` folder
5. Save and wait for deployment

Your site will be available at: `https://[username].github.io/[repository-name]/`

## Privacy

This application is designed with privacy as the top priority:
- No data is sent to any server
- All AI processing happens locally in your browser
- No cookies or tracking
- No analytics
- Your diary stays on your device

## Browser Requirements

- Modern browser with ES6 module support
- WebGPU or WebAssembly support
- Recommended: Chrome, Edge, or Firefox (latest versions)

## License

MIT License - feel free to use and modify for your needs.

## Development

To run locally:
1. Clone the repository
2. Open `index.html` in a modern web browser
3. Or use a simple HTTP server: `python -m http.server 8000`

---

Built with ❤️ for privacy-conscious diary enthusiasts
