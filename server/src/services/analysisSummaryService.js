function round(value, digits = 2) {
  return Number(value.toFixed(digits));
}

function average(values) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function getTopContributor(items) {
  const frequencies = new Map();

  items.forEach((item) => {
    const feature = item.contributors?.[0]?.feature;

    if (feature) {
      frequencies.set(feature, (frequencies.get(feature) ?? 0) + 1);
    }
  });

  let winner = "No dominant feature yet";
  let winnerCount = 0;

  frequencies.forEach((count, feature) => {
    if (count > winnerCount) {
      winner = feature;
      winnerCount = count;
    }
  });

  return winner;
}

function buildTrend(recentItems) {
  const currentWindow = recentItems.slice(0, 3).map((item) => item.stressScore ?? 0);
  const previousWindow = recentItems
    .slice(3, 6)
    .map((item) => item.stressScore ?? 0);

  if (!previousWindow.length) {
    return {
      direction: "stable",
      deltaScore: 0,
    };
  }

  const deltaScore = average(currentWindow) - average(previousWindow);

  return {
    direction:
      deltaScore > 4 ? "rising" : deltaScore < -4 ? "falling" : "stable",
    deltaScore: round(deltaScore, 1),
  };
}

export function buildAnalysisSummary(items, totalAnalyses, storageMode) {
  const scores = items.map((item) => item.stressScore ?? 0);
  const confidences = items.map((item) => item.confidence ?? 0);
  const levelCounts = {
    Low: 0,
    Moderate: 0,
    High: 0,
  };
  const sourceBreakdown = {
    microphone: 0,
    upload: 0,
    unknown: 0,
  };

  items.forEach((item) => {
    if (levelCounts[item.stressLevel] !== undefined) {
      levelCounts[item.stressLevel] += 1;
    }

    const sourceType = item.clientMeta?.sourceType ?? "unknown";

    if (sourceBreakdown[sourceType] !== undefined) {
      sourceBreakdown[sourceType] += 1;
    } else {
      sourceBreakdown.unknown += 1;
    }
  });

  const latest = items[0];
  const recentScores = [...items]
    .slice(0, 7)
    .reverse()
    .map((item) => ({
      id: item._id,
      stressScore: item.stressScore,
      stressLevel: item.stressLevel,
      createdAt: item.createdAt,
    }));

  return {
    totalAnalyses,
    storageMode,
    averageScore: round(average(scores), 1),
    averageConfidence: round(average(confidences) * 100, 1),
    highestScore: scores.length ? Math.max(...scores) : 0,
    latestStressLevel: latest?.stressLevel ?? "No data",
    latestScore: latest?.stressScore ?? 0,
    levelCounts,
    sourceBreakdown,
    topContributor: getTopContributor(items),
    trend: buildTrend(items),
    recentScores,
  };
}
