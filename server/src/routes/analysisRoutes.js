import { Router } from "express";
import {
  analyzeVoiceFeatures,
  getAnalysisHistory,
  getAnalysisSummary,
} from "../controllers/analysisController.js";

const router = Router();

router.get("/summary", getAnalysisSummary);
router.get("/", getAnalysisHistory);
router.post("/analyze", analyzeVoiceFeatures);

export default router;
