# Diary Sentiment Analysis

A privacy-first web application for analyzing sentiment in diary entries. All processing happens locally in your browser using WebGPU-accelerated AI models.

## Features

- 📁 **Simple Upload**: Drag and drop or select your diary JSON file
- 🔒 **Privacy First**: All analysis happens in your browser - your data never leaves your device
- 🚀 **WebGPU Powered**: Fast, client-side AI sentiment analysis
- 📊 **Interactive Visualization**: Zoom and pan through your sentiment timeline
- 📱 **Responsive Design**: Works on desktop and mobile devices
- ⚡ **GitHub Pages Ready**: Static site, no server required
- 🎯 **Accurate Analysis**: Uses the same anchor-based embedding methodology as the Python version

## Sentiment Analysis Methodology

This web app uses **exactly the same logic** as the Python version:

1. **Anchor Texts**: Two sentiment anchors are defined:
   - Positive: "Positive Stimmung, Freude, Glück, Optimismus, Erfolg"
   - Negative: "Negative Stimmung, Trauer, Wut, Angst, Stress, Sorgen"

2. **Embedding Creation**: 
   - Anchor texts are converted to normalized embeddings
   - Each diary entry is converted to a normalized embedding
   - Uses multilingual sentence transformer (paraphrase-multilingual-MiniLM-L12-v2)

3. **Similarity Calculation**:
   - Cosine similarity is calculated between each diary entry and both anchors
   - `similarity_positive` = similarity to positive anchor
   - `similarity_negative` = similarity to negative anchor

4. **Sentiment Score**:
   ```
   sentiment_score = similarity_positive - similarity_negative
   ```
   - Positive score → positive sentiment
   - Negative score → negative sentiment
   - Score around 0 → neutral sentiment

5. **Daily Aggregation**:
   - Multiple entries per day are averaged
   - Results displayed in an interactive time-series graph

**Note**: While the Python version uses `google/embeddinggemma-300m`, the web version uses `paraphrase-multilingual-MiniLM-L12-v2` as EmbeddingGemma is not available in browsers. However, the **exact same calculation methodology** ensures comparable results.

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
- **Chart.js**: Interactive data visualization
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
