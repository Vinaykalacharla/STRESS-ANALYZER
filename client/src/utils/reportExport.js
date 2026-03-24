function buildReportText(analysis, summary) {
  const lines = [
    "Vocal Stress Lens Report",
    "========================",
    "",
    `Generated at: ${new Date().toLocaleString()}`,
    `Stress level: ${analysis.stressLevel}`,
    `Stress score: ${analysis.stressScore}/100`,
    `Confidence: ${Math.round((analysis.confidence ?? 0) * 100)}%`,
    `Duration: ${analysis.durationSeconds}s`,
    `Input source: ${analysis.clientMeta?.sourceType ?? "unknown"}`,
    analysis.clientMeta?.fileName
      ? `Audio file: ${analysis.clientMeta.fileName}`
      : "",
    "",
    "Explanation",
    "-----------",
    analysis.explanation,
    "",
    "Top contributors",
    "----------------",
    ...(analysis.contributors ?? []).slice(0, 4).map((item) => {
      return `- ${item.feature}: ${item.impact}% | ${item.observation}`;
    }),
    "",
    "Risk flags",
    "----------",
    ...((analysis.riskFlags ?? []).length
      ? analysis.riskFlags.map((flag) => `- ${flag}`)
      : ["- No strong risk flags triggered"]),
    "",
    "Suggestions",
    "-----------",
    ...(analysis.suggestions ?? []).map((item) => `- ${item}`),
    "",
    "Dashboard summary",
    "-----------------",
    summary
      ? `Average score across recent analyses: ${summary.averageScore}/100`
      : "Average score across recent analyses: not available",
    summary
      ? `Trend direction: ${summary.trend?.direction ?? "stable"}`
      : "Trend direction: not available",
    summary
      ? `Top recurring contributor: ${summary.topContributor ?? "N/A"}`
      : "Top recurring contributor: not available",
    "",
    analysis.disclaimer,
    "",
  ].filter(Boolean);

  return lines.join("\n");
}

export function exportAnalysisReport(analysis, summary) {
  const text = buildReportText(analysis, summary);
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

  link.href = url;
  link.download = `vocal-stress-report-${timestamp}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
