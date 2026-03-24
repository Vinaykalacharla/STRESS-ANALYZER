import { randomUUID } from "node:crypto";
import { isDatabaseReady } from "../config/db.js";
import Analysis from "../models/Analysis.js";

const fallbackAnalyses = [];

function createFallbackAnalysis(analysis) {
  const timestamp = new Date().toISOString();

  return {
    _id: randomUUID(),
    ...analysis,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function getStorageMode() {
  return isDatabaseReady() ? "mongo" : "memory";
}

export async function saveAnalysis(analysis) {
  if (isDatabaseReady()) {
    return Analysis.create(analysis);
  }

  const fallbackAnalysis = createFallbackAnalysis(analysis);
  fallbackAnalyses.unshift(fallbackAnalysis);
  fallbackAnalyses.splice(50);

  return fallbackAnalysis;
}

export async function listAnalyses(limit = 10) {
  if (isDatabaseReady()) {
    return Analysis.find().sort({ createdAt: -1 }).limit(limit).lean();
  }

  return fallbackAnalyses.slice(0, limit);
}

export async function countAnalyses() {
  if (isDatabaseReady()) {
    return Analysis.countDocuments();
  }

  return fallbackAnalyses.length;
}
