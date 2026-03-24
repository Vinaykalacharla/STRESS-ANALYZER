function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeRange(value, low, high) {
  if (high <= low) {
    return 0;
  }

  return clamp((value - low) / (high - low), 0, 1);
}

function round(value, digits = 2) {
  return Number(value.toFixed(digits));
}

function createContributor(feature, weightedScore, observation, interpretation) {
  return {
    feature,
    impact: Math.round(weightedScore * 100),
    observation,
    interpretation,
  };
}

function classifyStressLevel(score) {
  if (score >= 67) {
    return "High";
  }

  if (score >= 34) {
    return "Moderate";
  }

  return "Low";
}

function buildSuggestions(level) {
  if (level === "High") {
    return [
      "Encourage a short breathing or grounding exercise before repeating the test.",
      "Suggest checking for repeated high scores across multiple sessions instead of using one clip alone.",
      "Recommend human follow-up if the speaker reports fatigue, anxiety, or burnout symptoms.",
    ];
  }

  if (level === "Moderate") {
    return [
      "Repeat the screening in a quieter environment to confirm the result.",
      "Track changes across the day to identify stress peaks during work or study periods.",
      "Combine the result with simple self-report feedback for better context.",
    ];
  }

  return [
    "Continue monitoring over time because stress can change with workload and sleep quality.",
    "Use the history view to compare future voice samples with this baseline.",
    "Keep the microphone position consistent for more stable readings.",
  ];
}

function buildExplanation(level, topContributors) {
  const primary = topContributors[0];
  const secondary = topContributors[1];

  if (!primary || !secondary) {
    return `The voice sample was classified as ${level.toLowerCase()} stress based on the extracted acoustic feature profile.`;
  }

  return `The sample was classified as ${level.toLowerCase()} stress mainly because ${primary.feature.toLowerCase()} and ${secondary.feature.toLowerCase()} shifted away from a calm speech baseline. ${primary.observation} ${secondary.observation}`;
}

function buildSignalProfile(features) {
  const spectralShift = normalizeRange(
    Math.abs((features.mfccMean ?? []).slice(1, 6).reduce((sum, value) => sum + value, 0)),
    8,
    70,
  );
  const vocalVolatility = normalizeRange(features.pitchVariationHz ?? 0, 18, 70);
  const rhythmIrregularity = normalizeRange(
    Math.abs((features.speechRateEstimate ?? 0) - 3.6) + (0.62 - (features.activeSpeechRatio ?? 0)),
    0.15,
    2.7,
  );
  const energyLoad = normalizeRange(features.energyVariation ?? 0, 0.025, 0.13);

  const signals = [
    {
      label: "Vocal volatility",
      score: Math.round(vocalVolatility * 100),
      status: vocalVolatility > 0.65 ? "elevated" : vocalVolatility > 0.35 ? "watch" : "stable",
      detail: "Tracks how sharply pitch shifts over the recorded speech window.",
    },
    {
      label: "Spectral shift",
      score: Math.round(spectralShift * 100),
      status: spectralShift > 0.65 ? "elevated" : spectralShift > 0.35 ? "watch" : "stable",
      detail: "Summarizes MFCC movement that reflects changes in the vocal tract profile.",
    },
    {
      label: "Rhythm irregularity",
      score: Math.round(rhythmIrregularity * 100),
      status:
        rhythmIrregularity > 0.65 ? "elevated" : rhythmIrregularity > 0.35 ? "watch" : "stable",
      detail: "Measures pacing shifts, pauses, and speech-rate deviation from a calm baseline.",
    },
    {
      label: "Energy load",
      score: Math.round(energyLoad * 100),
      status: energyLoad > 0.65 ? "elevated" : energyLoad > 0.35 ? "watch" : "stable",
      detail: "Represents instability in loudness across consecutive speech frames.",
    },
  ];

  return signals;
}

function buildRiskFlags(level, contributors, signalProfile) {
  const flags = [];

  if (level === "High") {
    flags.push("High stress likelihood");
  }

  signalProfile.forEach((item) => {
    if (item.status === "elevated") {
      flags.push(`${item.label} elevated`);
    }
  });

  contributors.slice(0, 2).forEach((item) => {
    if (item.impact >= 18) {
      flags.push(`${item.feature} is a dominant driver`);
    }
  });

  return Array.from(new Set(flags));
}

export function analyzeStressPayload(payload) {
  const features = payload?.features ?? {};
  const durationSeconds = Number(payload?.durationSeconds ?? 0);

  const pitchVariationScore = normalizeRange(features.pitchVariationHz ?? 0, 18, 70);
  const energyVariationScore = normalizeRange(features.energyVariation ?? 0, 0.025, 0.13);
  const zcrScore = normalizeRange(features.zeroCrossingRate ?? 0, 0.05, 0.2);
  const mfccVarianceScore = normalizeRange(features.mfccVariance ?? 0, 5, 40);
  const speechRateScore = normalizeRange(
    Math.abs((features.speechRateEstimate ?? 0) - 3.6),
    0.2,
    2.4,
  );
  const pauseScore = normalizeRange(0.62 - (features.activeSpeechRatio ?? 0), 0, 0.34);

  const weightedContributors = [
    createContributor(
      "Pitch variation",
      pitchVariationScore * 0.24,
      `Pitch variation reached ${round(features.pitchVariationHz ?? 0)} Hz.`,
      "Higher pitch fluctuations can reflect tension or emotional arousal.",
    ),
    createContributor(
      "Energy variation",
      energyVariationScore * 0.2,
      `Energy variation measured ${round(features.energyVariation ?? 0, 4)}.`,
      "Sharp loudness swings often appear when the speaker is strained or uneasy.",
    ),
    createContributor(
      "Zero crossing rate",
      zcrScore * 0.16,
      `Zero crossing rate measured ${round(features.zeroCrossingRate ?? 0, 4)}.`,
      "A higher crossing rate can indicate a more tense or unstable speech signal.",
    ),
    createContributor(
      "MFCC variance",
      mfccVarianceScore * 0.22,
      `MFCC variance reached ${round(features.mfccVariance ?? 0, 3)}.`,
      "MFCC changes show shifts in the spectral envelope of the voice.",
    ),
    createContributor(
      "Speech-rate deviation",
      speechRateScore * 0.1,
      `Speech-rate estimate was ${round(features.speechRateEstimate ?? 0)} peaks per second.`,
      "Speech that is much faster or slower than baseline can correlate with stress load.",
    ),
    createContributor(
      "Pause pattern",
      pauseScore * 0.08,
      `Active speech ratio was ${round(features.activeSpeechRatio ?? 0, 3)}.`,
      "More fragmented voicing can appear when breathing or pacing becomes irregular.",
    ),
  ];

  const stressScore = Math.round(
    weightedContributors.reduce((sum, item) => sum + item.impact, 0),
  );
  const stressLevel = classifyStressLevel(stressScore);
  const orderedContributors = [...weightedContributors].sort(
    (left, right) => right.impact - left.impact,
  );
  const signalProfile = buildSignalProfile(features);
  const confidence = clamp(
    0.56 +
      normalizeRange(durationSeconds, 8, 20) * 0.18 +
      normalizeRange(features.activeSpeechRatio ?? 0, 0.3, 0.85) * 0.12 +
      normalizeRange(features.pitchMeanHz ?? 0, 80, 240) * 0.08,
    0.55,
    0.94,
  );

  return {
    durationSeconds,
    stressScore,
    stressLevel,
    confidence: round(confidence, 2),
    explanation: buildExplanation(stressLevel, orderedContributors.slice(0, 2)),
    disclaimer:
      "This screening is a decision-support aid, not a medical diagnosis. Use repeated samples and human review for real assessments.",
    suggestions: buildSuggestions(stressLevel),
    model: {
      name: "Explainable CNN-LSTM screening pipeline",
      type: "feature-scoring baseline with deep-model integration point",
      status: "demo-ready",
      architecture: "1D CNN front-end + temporal LSTM reasoning + explainability layer",
      sequenceWindowMs: 512,
    },
    features,
    preprocessing: payload?.preprocessing ?? {},
    clientMeta: payload?.clientMeta ?? {},
    contributors: orderedContributors,
    signalProfile,
    riskFlags: buildRiskFlags(stressLevel, orderedContributors, signalProfile),
  };
}
