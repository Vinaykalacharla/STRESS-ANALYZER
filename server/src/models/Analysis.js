import mongoose from "mongoose";

const featureSchema = new mongoose.Schema(
  {
    mfccMean: {
      type: [Number],
      default: [],
    },
    mfccVariance: Number,
    pitchMeanHz: Number,
    pitchVariationHz: Number,
    energyMean: Number,
    energyVariation: Number,
    zeroCrossingRate: Number,
    activeSpeechRatio: Number,
    speechRateEstimate: Number,
  },
  { _id: false },
);

const contributorSchema = new mongoose.Schema(
  {
    feature: String,
    impact: Number,
    observation: String,
    interpretation: String,
  },
  { _id: false },
);

const preprocessingSchema = new mongoose.Schema(
  {
    noiseGateThreshold: Number,
    normalization: String,
    mfccImplementation: String,
  },
  { _id: false },
);

const clientMetaSchema = new mongoose.Schema(
  {
    submittedAt: String,
    app: String,
    sourceType: String,
    fileName: String,
  },
  { _id: false },
);

const signalProfileSchema = new mongoose.Schema(
  {
    label: String,
    score: Number,
    status: String,
    detail: String,
  },
  { _id: false },
);

const analysisSchema = new mongoose.Schema(
  {
    durationSeconds: Number,
    stressScore: Number,
    stressLevel: {
      type: String,
      enum: ["Low", "Moderate", "High"],
    },
    confidence: Number,
    explanation: String,
    disclaimer: String,
    suggestions: {
      type: [String],
      default: [],
    },
    model: {
      name: String,
      type: String,
      status: String,
      architecture: String,
      sequenceWindowMs: Number,
    },
    features: featureSchema,
    preprocessing: preprocessingSchema,
    clientMeta: clientMetaSchema,
    contributors: {
      type: [contributorSchema],
      default: [],
    },
    signalProfile: {
      type: [signalProfileSchema],
      default: [],
    },
    riskFlags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Analysis", analysisSchema);
