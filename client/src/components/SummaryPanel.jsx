function getBarHeight(score) {
  return `${Math.max(12, Math.round((score / 100) * 100))}%`;
}

function SummaryPanel({ summary, isLoading }) {
  if (isLoading) {
    return (
      <section className="glass-panel">
        <div className="section-heading">
          <span className="eyebrow">Dashboard</span>
          <h2>Loading screening analytics</h2>
        </div>
        <div className="loading-grid">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      </section>
    );
  }

  if (!summary) {
    return null;
  }

  return (
    <section className="glass-panel summary-panel">
      <div className="section-heading">
        <span className="eyebrow">Dashboard</span>
        <h2>Recent screening analytics</h2>
      </div>

      <div className="summary-grid">
        <article className="metric-card accent">
          <span>Total screenings</span>
          <strong>{summary.totalAnalyses}</strong>
        </article>
        <article className="metric-card">
          <span>Average score</span>
          <strong>{summary.averageScore}/100</strong>
        </article>
        <article className="metric-card">
          <span>Average confidence</span>
          <strong>{summary.averageConfidence}%</strong>
        </article>
        <article className="metric-card">
          <span>Storage mode</span>
          <strong>{summary.storageMode}</strong>
        </article>
      </div>

      <div className="two-column-grid">
        <article className="sub-panel">
          <h3>Trend and coverage</h3>
          <div className="feature-table">
            <div>
              <span>Latest result</span>
              <strong>
                {summary.latestStressLevel} ({summary.latestScore}/100)
              </strong>
            </div>
            <div>
              <span>Trend</span>
              <strong>
                {summary.trend?.direction ?? "stable"} ({summary.trend?.deltaScore ?? 0})
              </strong>
            </div>
            <div>
              <span>High likelihood count</span>
              <strong>{summary.levelCounts?.High ?? 0}</strong>
            </div>
            <div>
              <span>Top recurring contributor</span>
              <strong>{summary.topContributor ?? "N/A"}</strong>
            </div>
          </div>
        </article>

        <article className="sub-panel">
          <h3>Recent score timeline</h3>
          <div className="timeline-chart">
            {(summary.recentScores ?? []).map((item) => (
              <div key={item.id} className="timeline-bar-group">
                <div
                  className={`timeline-bar ${item.stressLevel?.toLowerCase() ?? "low"}`}
                  style={{ height: getBarHeight(item.stressScore ?? 0) }}
                  title={`${item.stressLevel} | ${item.stressScore}/100`}
                />
                <small>{new Date(item.createdAt).toLocaleDateString()}</small>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

export default SummaryPanel;
