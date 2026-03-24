import {
  countAnalyses,
  getStorageMode,
  listAnalyses,
  saveAnalysis,
} from "../services/analysisStore.js";
import { buildAnalysisSummary } from "../services/analysisSummaryService.js";
import { analyzeStressPayload } from "../services/stressAnalysisService.js";

const REQUIRED_FEATURE_KEYS = [
  "mfccVariance",
  "pitchMeanHz",
  "pitchVariationHz",
  "energyMean",
  "energyVariation",
  "zeroCrossingRate",
  "activeSpeechRatio",
  "speechRateEstimate",
];

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validatePayload(payload) {
  const errors = [];

  if (!payload || typeof payload !== "object") {
    return {
      errors: ["Analysis payload is required."],
      data: null,
    };
  }

  const durationSeconds = Number(payload.durationSeconds);

  if (!Number.isFinite(durationSeconds) || durationSeconds < 2 || durationSeconds > 120) {
    errors.push("Duration must be a finite number between 2 and 120 seconds.");
  }

  const features = {};

  REQUIRED_FEATURE_KEYS.forEach((key) => {
    const value = Number(payload.features?.[key]);

    if (!Number.isFinite(value)) {
      errors.push(`Feature "${key}" must be a finite number.`);
      return;
    }

    features[key] = value;
  });

  const mfccMean = Array.isArray(payload.features?.mfccMean)
    ? payload.features.mfccMean
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value))
        .slice(0, 13)
    : [];

  return {
    errors,
    data: {
      durationSeconds,
      features: {
        ...features,
        mfccMean,
      },
      preprocessing: {
        noiseGateThreshold: Number(payload.preprocessing?.noiseGateThreshold ?? 0),
        normalization: normalizeText(payload.preprocessing?.normalization),
        mfccImplementation: normalizeText(payload.preprocessing?.mfccImplementation),
      },
      clientMeta: {
        submittedAt: normalizeText(payload.clientMeta?.submittedAt),
        app: normalizeText(payload.clientMeta?.app),
        sourceType: normalizeText(payload.clientMeta?.sourceType) || "unknown",
        fileName: normalizeText(payload.clientMeta?.fileName),
      },
    },
  };
}

export async function analyzeVoiceFeatures(request, response, next) {
  try {
    const { errors, data } = validatePayload(request.body);

    if (errors.length) {
      return response.status(400).json({
        message: errors.join(" "),
      });
    }

    const analysis = analyzeStressPayload(data);
    const persisted = await saveAnalysis(analysis);

    return response.status(201).json({
      item: persisted,
      storageMode: getStorageMode(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAnalysisHistory(_request, response, next) {
  try {
    const items = await listAnalyses(10);

    return response.json({
      items,
      persistence: getStorageMode(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAnalysisSummary(_request, response, next) {
  try {
    const items = await listAnalyses(12);
    const totalAnalyses = await countAnalyses();

    return response.json({
      summary: buildAnalysisSummary(items, totalAnalyses, getStorageMode()),
    });
  } catch (error) {
    return next(error);
  }
}
