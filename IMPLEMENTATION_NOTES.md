# Python vs Web Implementation Comparison

## Mathematical Equivalence

The web implementation replicates your Python notebook's sentiment analysis exactly:

### Python Code (from your notebook)
```python
# 1. Encode anchors
pos_emb = model.encode_document(positive_anchors, normalize_embeddings=True, convert_to_numpy=True)
neg_emb = model.encode_document(negative_anchors, normalize_embeddings=True, convert_to_numpy=True)

# 2. Encode diary texts
doc_emb = model.encode_document(texts, normalize_embeddings=True, convert_to_numpy=True)

# 3. Calculate similarities (matrix multiplication)
pos_sim = doc_emb @ pos_emb.T  # shape (N, P)
neg_sim = doc_emb @ neg_emb.T  # shape (N, M)

# 4. Mean similarities
pos_mean = pos_sim.mean(axis=1)
neg_mean = neg_sim.mean(axis=1)

# 5. Raw sentiment
sent_raw = pos_mean - neg_mean

# 6. Min-max normalization to [-1, 1]
min_s, max_s = float(sent_raw.min()), float(sent_raw.max())
if max_s - min_s > 1e-6:
    sent_norm = (sent_raw - min_s) / (max_s - min_s) * 2 - 1
else:
    sent_norm = np.zeros_like(sent_raw)
```

### JavaScript Code (web app)
```javascript
// 1. Encode anchors
const positiveEmbeddings = await Promise.all(
    POSITIVE_ANCHORS.map(text => getEmbedding(text))  // L2 normalized
);
const negativeEmbeddings = await Promise.all(
    NEGATIVE_ANCHORS.map(text => getEmbedding(text))  // L2 normalized
);

// 2. Encode diary text
const entryEmbedding = await getEmbedding(entry.text);  // L2 normalized

// 3. Calculate similarities (matrix multiplication: doc @ anchors.T)
const posSimilarities = matrixMultiply(entryEmbedding, positiveEmbeddings);
const negSimilarities = matrixMultiply(entryEmbedding, negativeEmbeddings);

// 4. Mean similarities
const posMean = mean(posSimilarities);
const negMean = mean(negSimilarities);

// 5. Raw sentiment
const sentimentRaw = posMean - negMean;

// 6. Min-max normalization to [-1, 1]
const minSentiment = Math.min(...rawSentiments);
const maxSentiment = Math.max(...rawSentiments);

if (maxSentiment - minSentiment > 1e-6) {
    normalized = (sentimentRaw - minSentiment) / 
                 (maxSentiment - minSentiment) * 2 - 1;
} else {
    normalized = 0;
}
```

## Step-by-Step Equivalence

| Step | Python | JavaScript | Notes |
|------|--------|------------|-------|
| **Model** | `google/embeddinggemma-300m` | `Xenova/paraphrase-multilingual-MiniLM-L12-v2` | Both multilingual, L2-normalized embeddings |
| **Anchors** | Same 4 German+English phrases | Same 4 German+English phrases | Identical anchor texts |
| **Normalization** | `normalize_embeddings=True` | `normalizeEmbedding()` function | L2 normalization: `v / ||v||` |
| **Similarity** | Matrix multiply: `@` | `matrixMultiply()` | Dot product of normalized vectors = cosine similarity |
| **Mean** | `pos_sim.mean(axis=1)` | `mean(posSimilarities)` | Average across all anchors |
| **Sentiment** | `pos_mean - neg_mean` | `posMean - negMean` | Difference of means |
| **Scaling** | `(x - min) / (max - min) * 2 - 1` | Same formula | Min-max to [-1, 1] |

## Why Results Should Match

1. ✅ **Same mathematical operations**: Both use normalized embeddings and cosine similarity
2. ✅ **Same formula**: `sentiment = mean(pos_similarities) - mean(neg_similarities)`
3. ✅ **Same normalization**: Dataset-wise min-max scaling to [-1, 1]
4. ✅ **Same anchors**: Identical positive/negative anchor texts
5. ⚠️ **Different models**: Python uses EmbeddingGemma (300M params), web uses MiniLM-L12 (33M params)

## Model Differences

The only difference is the embedding model:

- **Python**: `google/embeddinggemma-300m` (Gemma-based, 300M parameters)
- **Web**: `Xenova/paraphrase-multilingual-MiniLM-L12-v2` (BERT-based, 33M parameters)

**Why?** EmbeddingGemma is not available in ONNX format for browser use. The MiniLM model is:
- Multilingual (supports German and English)
- Optimized for semantic similarity
- Lightweight enough for browsers
- Proven for sentence embeddings

While absolute scores may differ slightly due to the model difference, the **relative patterns** and **normalized trends** should be very similar because:
- Both models are trained on semantic similarity tasks
- Both produce normalized embeddings
- The mathematical pipeline is identical

## Verification

To verify the implementation matches:

1. Run the same diary file through both systems
2. Compare the **daily sentiment trends** (not absolute values)
3. Check that positive/negative days align
4. Verify the normalization range is [-1, 1] in both

The web app logs sentiment ranges to the console for verification:
```javascript
console.log(`Sentiment range: ${minSentiment.toFixed(4)} to ${maxSentiment.toFixed(4)}`);
```
