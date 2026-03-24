function HistoryPanel({ history, isLoading, onSelect, selectedAnalysisId }) {
  return (
    <section className="glass-panel history-panel">
      <div className="section-heading">
        <span className="eyebrow">Stored results</span>
        <h2>Recent screenings</h2>
      </div>

      {isLoading ? (
        <p className="muted-copy">Loading saved analyses from MongoDB...</p>
      ) : null}

      {!isLoading && !history.length ? (
        <p className="muted-copy">
          No analyses are stored yet. Run the first voice screening to create a
          history trail.
        </p>
      ) : null}

      {history.length ? (
        <div className="history-list">
          {history.map((item) => (
            <button
              key={item._id}
              className={`history-card button-card ${
                selectedAnalysisId === item._id ? "selected" : ""
              }`}
              onClick={() => onSelect?.(item)}
              type="button"
            >
              <div className="history-head">
                <strong>{item.stressLevel}</strong>
                <span>{item.stressScore}/100</span>
              </div>
              <p>{item.explanation}</p>
              <small>
                {(item.clientMeta?.sourceType ?? "unknown").toUpperCase()} |{" "}
                {item.durationSeconds}s |{" "}
                {new Date(item.createdAt).toLocaleString()} | Confidence{" "}
                {Math.round((item.confidence ?? 0) * 100)}%
              </small>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

export default HistoryPanel;
