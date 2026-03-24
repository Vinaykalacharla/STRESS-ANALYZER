function formatNumber(value, digits = 2) {
  return Number(value ?? 0).toFixed(digits);
}

function ResultsPanel({ analysis, error, isAnalyzing, onExport }) {
  if (error) {
    return (
      <section className="glass-panel">
        <div className="section-heading">
          <span className="eyebrow">Analysis output</span>
          <h2>Unable to complete the screening</h2>
        </div>
        <div className="notice danger">{error}</div>
      </section>
    );
  }

  if (isAnalyzing) {
    return (
      <section className="glass-panel results-panel">
        <div className="section-heading">
          <span className="eyebrow">Analysis output</span>
          <h2>Computing explainable stress signals</h2>
        </div>
        <div className="loading-grid">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      </section>
    );
  }

  if (!analysis) {
    return (
      <section className="glass-panel results-panel">
        <div className="section-heading">
          <span className="eyebrow">Analysis output</span>
          <h2>Results will appear here</h2>
        </div>
        <p className="muted-copy">
          The system reports the stress level, confidence, top contributing voice
          features, and practical suggestions after the recording is processed.
        </p>
      </section>
    );
  }

  return (
    <section className="glass-panel results-panel">
      <div className="section-heading">
        <span className="eyebrow">Analysis output</span>
        <h2>{analysis.stressLevel} stress likelihood detected</h2>
      </div>

      <div className="metrics-grid">
        <article className="metric-card accent">
          <span>Stress score</span>
          <strong>{analysis.stressScore}/100</strong>
        </article>
        <article className="metric-card">
          <span>Confidence</span>
          <strong>{Math.round((analysis.confidence ?? 0) * 100)}%</strong>
        </article>
        <article className="metric-card">
          <span>Speech duration</span>
          <strong>{formatNumber(analysis.durationSeconds)}s</strong>
        </article>
        <article className="metric-card">
          <span>Pipeline</span>
          <strong>{analysis.model?.name ?? "Explainable screening"}</strong>
        </article>
      </div>

      <article className="result-summary">
        <h3>Why this result was predicted</h3>
        <p>{analysis.explanation}</p>
      </article>

      <div className="actions-row compact">
        <button className="secondary-button" onClick={onExport} type="button">
          Export report
        </button>
        <div className="source-badge">
          Source: {analysis.clientMeta?.sourceType ?? "unknown"}
        </div>
      </div>

      <div className="two-column-grid">
        <article className="sub-panel">
          <h3>Top feature contributors</h3>
          <div className="contributors-list">
            {(analysis.contributors ?? []).map((item) => (
              <div key={item.feature} className="contributor-item">
                <div className="contributor-head">
                  <strong>{item.feature}</strong>
                  <span>{item.impact}% impact</span>
                </div>
                <p>{item.observation}</p>
                <small>{item.interpretation}</small>
              </div>
            ))}
          </div>
        </article>

        <article className="sub-panel">
          <h3>Extracted voice features</h3>
          <div className="feature-table">
            <div>
              <span>MFCC variance</span>
              <strong>{formatNumber(analysis.features?.mfccVariance, 3)}</strong>
            </div>
            <div>
              <span>Pitch mean</span>
              <strong>{formatNumber(analysis.features?.pitchMeanHz)} Hz</strong>
            </div>
            <div>
              <span>Pitch variation</span>
              <strong>{formatNumber(analysis.features?.pitchVariationHz)} Hz</strong>
            </div>
            <div>
              <span>Energy mean</span>
              <strong>{formatNumber(analysis.features?.energyMean, 4)}</strong>
            </div>
            <div>
              <span>Energy variation</span>
              <strong>{formatNumber(analysis.features?.energyVariation, 4)}</strong>
            </div>
            <div>
              <span>Zero crossing rate</span>
              <strong>{formatNumber(analysis.features?.zeroCrossingRate, 4)}</strong>
            </div>
            <div>
              <span>Speech rate estimate</span>
              <strong>
                {formatNumber(analysis.features?.speechRateEstimate)} peaks/s
              </strong>
            </div>
            <div>
              <span>Active speech ratio</span>
              <strong>{formatNumber(analysis.features?.activeSpeechRatio, 3)}</strong>
            </div>
          </div>
        </article>
      </div>

      <div className="two-column-grid">
        <article className="sub-panel">
          <h3>Signal profile</h3>
          <div className="contributors-list">
            {(analysis.signalProfile ?? []).map((item) => (
              <div key={item.label} className="contributor-item">
                <div className="contributor-head">
                  <strong>{item.label}</strong>
                  <span>{item.score}/100</span>
                </div>
                <p>{item.detail}</p>
                <small>Status: {item.status}</small>
              </div>
            ))}
          </div>
        </article>

        <article className="sub-panel">
          <h3>Risk flags and model</h3>
          <ul className="suggestion-list">
            {(analysis.riskFlags ?? []).length ? (
              analysis.riskFlags.map((item) => <li key={item}>{item}</li>)
            ) : (
              <li>No strong risk flags were triggered in this sample.</li>
            )}
          </ul>
          <p className="muted-copy">
            {analysis.model?.architecture ?? analysis.model?.type}
          </p>
        </article>
      </div>

      <article className="sub-panel">
        <h3>Suggestions</h3>
        <ul className="suggestion-list">
          {(analysis.suggestions ?? []).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </article>

      <p className="disclaimer">{analysis.disclaimer}</p>
    </section>
  );
}

export default ResultsPanel;
