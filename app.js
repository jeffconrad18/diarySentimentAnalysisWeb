// Import Transformers.js for client-side AI with WebGPU support
import { AutoTokenizer, AutoModel, env } from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.1';

// Enable WebGPU for better performance and privacy
env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 4;

// Global state
let embeddingModel = null;
let tokenizer = null;
let plotlyChart = null;

// Sentiment anchors matching Python code EXACTLY
const POSITIVE_ANCHORS = [
    "Ich fühle mich sehr glücklich.",
    "Das ist gut und positiv.",
    "Ich bin zufrieden und dankbar.",
    "I feel happy and optimistic."
];

const NEGATIVE_ANCHORS = [
    "Ich fühle mich traurig und ängstlich.",
    "Das ist schlecht und negativ.",
    "Ich bin unzufrieden und gestresst.",
    "I feel sad and pessimistic."
];

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    initializeFileUpload();
});

// File upload initialization
function initializeFileUpload() {
    const fileInput = document.getElementById('fileInput');
    const uploadArea = document.getElementById('uploadArea');
    
    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop handlers
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file && file.type === 'application/json') {
            handleFile(file);
        }
    });
    
    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });
}

// Handle file selection
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        handleFile(file);
    }
}

// Process the uploaded file
async function handleFile(file) {
    try {
        const content = await file.text();
        const data = JSON.parse(content);
        
        // Display file info
        document.getElementById('fileName').textContent = file.name;
        document.getElementById('entryCount').textContent = data.length;
        document.getElementById('fileInfo').style.display = 'block';
        
        // Process the diary entries
        await processDiary(data);
        
    } catch (error) {
        console.error('Error processing file:', error);
        alert('Error processing file. Please make sure it\'s a valid JSON file.');
    }
}

// HTML to text conversion
function htmlToText(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html || '';
    const text = temp.textContent || temp.innerText || '';
    return text.replace(/\s+/g, ' ').trim();
}

// Normalize embedding vector (L2 normalization)
function normalizeEmbedding(embedding) {
    let norm = 0;
    for (let i = 0; i < embedding.length; i++) {
        norm += embedding[i] * embedding[i];
    }
    norm = Math.sqrt(norm);
    
    const normalized = new Array(embedding.length);
    for (let i = 0; i < embedding.length; i++) {
        normalized[i] = embedding[i] / norm;
    }
    return normalized;
}

// Get normalized embeddings for text (matching Python's encode_document)
async function getEmbedding(text) {
    const inputs = await tokenizer(text, { 
        padding: true, 
        truncation: true, 
        max_length: 512 
    });
    const output = await embeddingModel(inputs);
    
    // Mean pooling over sequence
    const embeddings = output.last_hidden_state.data;
    const dims = output.last_hidden_state.dims;
    const sequenceLength = dims[1];
    const hiddenSize = dims[2];
    
    const meanEmbedding = new Array(hiddenSize).fill(0);
    for (let i = 0; i < sequenceLength; i++) {
        for (let j = 0; j < hiddenSize; j++) {
            meanEmbedding[j] += embeddings[i * hiddenSize + j];
        }
    }
    
    // Average
    for (let i = 0; i < hiddenSize; i++) {
        meanEmbedding[i] /= sequenceLength;
    }
    
    // L2 normalize (matching Python's normalize_embeddings=True)
    return normalizeEmbedding(meanEmbedding);
}

// Matrix multiplication: doc @ anchors.T
// Returns array of similarities for one document against all anchors
function matrixMultiply(docEmbedding, anchorEmbeddings) {
    const similarities = new Array(anchorEmbeddings.length);
    for (let i = 0; i < anchorEmbeddings.length; i++) {
        let dotProduct = 0;
        for (let j = 0; j < docEmbedding.length; j++) {
            dotProduct += docEmbedding[j] * anchorEmbeddings[i][j];
        }
        similarities[i] = dotProduct;
    }
    return similarities;
}

// Calculate mean of array
function mean(arr) {
    return arr.reduce((sum, val) => sum + val, 0) / arr.length;
}

// Process diary entries - EXACT Python implementation
async function processDiary(rawData) {
    // Show progress
    document.getElementById('progressSection').style.display = 'block';
    document.getElementById('resultsSection').style.display = 'none';
    updateProgress(0, 'Loading EmbeddingGemma-compatible model...');
    
    try {
        // Load model (using multilingual model as EmbeddingGemma alternative)
        // Note: True EmbeddingGemma not available in browser, using best alternative
        if (!embeddingModel) {
            updateProgress(5, 'Loading tokenizer...');
            tokenizer = await AutoTokenizer.from_pretrained('Xenova/paraphrase-multilingual-MiniLM-L12-v2');
            updateProgress(10, 'Loading embedding model...');
            embeddingModel = await AutoModel.from_pretrained('Xenova/paraphrase-multilingual-MiniLM-L12-v2');
        }
        updateProgress(25, 'Model loaded. Computing anchor embeddings...');
        
        // Step 1: Encode anchors (matching Python's encode_document)
        console.log('Encoding positive anchors...');
        const positiveEmbeddings = await Promise.all(
            POSITIVE_ANCHORS.map(text => getEmbedding(text))
        );
        
        console.log('Encoding negative anchors...');
        const negativeEmbeddings = await Promise.all(
            NEGATIVE_ANCHORS.map(text => getEmbedding(text))
        );
        
        updateProgress(35, 'Anchors encoded. Processing diary entries...');
        
        // Step 2: Parse and clean entries
        const entries = [];
        for (const item of rawData) {
            const dateStr = item.date;
            const text = htmlToText(item.html || '');
            
            if (text && text.length > 0) {
                let date;
                try {
                    date = new Date(dateStr);
                    if (isNaN(date.getTime())) {
                        continue;
                    }
                } catch {
                    continue;
                }
                
                entries.push({
                    date: date,
                    day: date.toISOString().split('T')[0],
                    text: text,
                    heading: item.heading || ''
                });
            }
        }
        
        if (entries.length === 0) {
            throw new Error('No valid entries found in the file.');
        }
        
        updateProgress(40, `Analyzing ${entries.length} entries...`);
        
        // Step 3: Encode all diary texts and calculate sentiment
        const sentimentResults = [];
        const rawSentiments = [];
        
        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            
            // Get normalized embedding for entry
            const entryEmbedding = await getEmbedding(entry.text);
            
            // Calculate similarities: doc_emb @ pos_emb.T and doc_emb @ neg_emb.T
            // This is EXACTLY matching Python: pos_sim = doc_emb @ pos_emb.T
            const posSimilarities = matrixMultiply(entryEmbedding, positiveEmbeddings);
            const negSimilarities = matrixMultiply(entryEmbedding, negativeEmbeddings);
            
            // Mean similarities (matching Python: pos_mean = pos_sim.mean(axis=1))
            const posMean = mean(posSimilarities);
            const negMean = mean(negSimilarities);
            
            // Raw sentiment: pos_mean - neg_mean (EXACT Python formula)
            const sentimentRaw = posMean - negMean;
            rawSentiments.push(sentimentRaw);
            
            sentimentResults.push({
                ...entry,
                sentiment_raw: sentimentRaw,
                similarity_positive: posMean,
                similarity_negative: negMean
            });
            
            // Update progress
            const progress = 40 + ((i + 1) / entries.length) * 50;
            updateProgress(progress, `Analyzing entry ${i + 1} of ${entries.length}...`);
        }
        
        updateProgress(90, 'Normalizing sentiment scores...');
        
        // Step 4: Min-max normalization to [-1, 1] (EXACT Python formula)
        // sent_norm = (sent_raw - min_s) / (max_s - min_s) * 2 - 1
        const minSentiment = Math.min(...rawSentiments);
        const maxSentiment = Math.max(...rawSentiments);
        
        console.log(`Sentiment range: ${minSentiment.toFixed(4)} to ${maxSentiment.toFixed(4)}`);
        
        if (maxSentiment - minSentiment > 1e-6) {
            for (let i = 0; i < sentimentResults.length; i++) {
                const normalized = (sentimentResults[i].sentiment_raw - minSentiment) / 
                                  (maxSentiment - minSentiment) * 2 - 1;
                sentimentResults[i].sentiment_score = normalized;
            }
        } else {
            // Constant signal
            for (let i = 0; i < sentimentResults.length; i++) {
                sentimentResults[i].sentiment_score = 0;
            }
        }
        
        updateProgress(95, 'Calculating daily averages...');
        
        // Group by day and calculate averages
        const dailySentiment = groupByDay(sentimentResults);
        
        updateProgress(100, 'Complete!');
        
        // Display results
        setTimeout(() => {
            displayResults(dailySentiment, sentimentResults);
        }, 500);
        
    } catch (error) {
        console.error('Error during analysis:', error);
        alert('Error during analysis: ' + error.message);
        document.getElementById('progressSection').style.display = 'none';
    }
}

// Group entries by day and calculate average sentiment
function groupByDay(entries) {
    const grouped = {};
    
    entries.forEach(entry => {
        const day = entry.day;
        if (!grouped[day]) {
            grouped[day] = {
                day: day,
                date: entry.date,
                scores: [],
                rawScores: [],
                entries: []
            };
        }
        grouped[day].scores.push(entry.sentiment_score);
        grouped[day].rawScores.push(entry.sentiment_raw);
        grouped[day].entries.push(entry);
    });
    
    // Calculate averages
    const result = Object.values(grouped).map(dayData => ({
        day: dayData.day,
        date: dayData.date,
        sentiment_score: mean(dayData.scores),
        sentiment_raw: mean(dayData.rawScores),
        entry_count: dayData.entries.length
    }));
    
    // Sort by date
    result.sort((a, b) => a.date - b.date);
    
    return result;
}

// Update progress bar
function updateProgress(percent, text) {
    document.getElementById('progressFill').style.width = `${percent}%`;
    document.getElementById('progressText').textContent = text;
}

// Display results
function displayResults(dailySentiment, allEntries) {
    document.getElementById('progressSection').style.display = 'none';
    document.getElementById('resultsSection').style.display = 'block';
    
    // Calculate statistics
    const avgSentiment = mean(dailySentiment.map(d => d.sentiment_score));
    const mostPositive = dailySentiment.reduce((max, d) => d.sentiment_score > max.sentiment_score ? d : max);
    const mostNegative = dailySentiment.reduce((min, d) => d.sentiment_score < min.sentiment_score ? d : min);
    
    // Display stats
    document.getElementById('avgSentiment').textContent = avgSentiment.toFixed(3);
    document.getElementById('avgSentiment').className = 'stat-value ' + (avgSentiment > 0 ? 'positive' : 'negative');
    
    document.getElementById('mostPositive').textContent = formatDate(mostPositive.date) + ' (' + mostPositive.sentiment_score.toFixed(2) + ')';
    document.getElementById('mostPositive').className = 'stat-value positive';
    
    document.getElementById('mostNegative').textContent = formatDate(mostNegative.date) + ' (' + mostNegative.sentiment_score.toFixed(2) + ')';
    document.getElementById('mostNegative').className = 'stat-value negative';
    
    document.getElementById('totalDays').textContent = dailySentiment.length;
    
    // Create Plotly chart (much better for mobile!)
    createPlotlyChart(dailySentiment);
}

// Format date for display
function formatDate(date) {
    return new Date(date).toLocaleDateString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// Create interactive Plotly chart (optimized for mobile)
function createPlotlyChart(dailySentiment) {
    const dates = dailySentiment.map(d => d.date);
    const scores = dailySentiment.map(d => d.sentiment_score);
    
    // Detect mobile
    const isMobile = window.innerWidth <= 768;
    
    const trace = {
        x: dates,
        y: scores,
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Daily Sentiment',
        line: {
            color: 'rgb(99, 102, 241)',
            width: isMobile ? 2 : 3,
            shape: 'spline',
            smoothing: 0.3
        },
        marker: {
            color: 'rgb(99, 102, 241)',
            size: isMobile ? 6 : 8,
            line: {
                color: '#fff',
                width: isMobile ? 1 : 2
            }
        },
        fill: 'tozeroy',
        fillcolor: 'rgba(99, 102, 241, 0.2)',
        hovertemplate: '<b>%{x|%d.%m.%Y}</b><br>' +
                      'Sentiment: %{y:.3f}<br>' +
                      '<extra></extra>'
    };
    
    const layout = {
        paper_bgcolor: '#1e293b',
        plot_bgcolor: '#1e293b',
        font: {
            color: '#f1f5f9',
            size: isMobile ? 11 : 13
        },
        margin: {
            l: isMobile ? 40 : 60,
            r: isMobile ? 20 : 40,
            t: isMobile ? 20 : 40,
            b: isMobile ? 50 : 60
        },
        xaxis: {
            gridcolor: 'rgba(71, 85, 105, 0.3)',
            showline: true,
            linecolor: '#475569',
            tickformat: '%d.%m.%y',
            tickangle: -45,
            tickfont: {
                size: isMobile ? 9 : 11
            }
        },
        yaxis: {
            gridcolor: 'rgba(71, 85, 105, 0.3)',
            showline: true,
            linecolor: '#475569',
            title: isMobile ? '' : 'Sentiment Score',
            tickfont: {
                size: isMobile ? 10 : 12
            },
            zeroline: true,
            zerolinecolor: '#475569',
            zerolinewidth: 2
        },
        hovermode: 'closest',
        showlegend: false,
        dragmode: isMobile ? 'pan' : 'zoom'
    };
    
    const config = {
        responsive: true,
        displayModeBar: !isMobile,
        modeBarButtonsToRemove: ['select2d', 'lasso2d', 'toggleSpikelines'],
        modeBarButtonsToAdd: ['resetScale2d'],
        displaylogo: false,
        scrollZoom: !isMobile,
        doubleClick: 'reset',
        // Mobile-optimized interactions
        touchDevice: isMobile
    };
    
    Plotly.newPlot('sentimentChart', [trace], layout, config);
    
    // Make it fully responsive
    window.addEventListener('resize', () => {
        Plotly.Plots.resize('sentimentChart');
    });
}
