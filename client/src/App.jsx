import { useEffect, useState } from "react";
import {
  analyzeVoice,
  fetchAnalysisHistory,
  fetchAnalysisSummary,
} from "./api/analysisApi.js";
import HistoryPanel from "./components/HistoryPanel.jsx";
import ProjectOverview from "./components/ProjectOverview.jsx";
import RecorderPanel from "./components/RecorderPanel.jsx";
import ResultsPanel from "./components/ResultsPanel.jsx";
import SummaryPanel from "./components/SummaryPanel.jsx";
import { useVoiceRecorder } from "./hooks/useVoiceRecorder.js";
import { extractVoiceFeatures } from "./utils/audioFeatures.js";
import { exportAnalysisReport } from "./utils/reportExport.js";

function App() {
  const recorder = useVoiceRecorder();
  const [analysis, setAnalysis] = useState(null);
  const [analysisError, setAnalysisError] = useState("");
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const loadDashboard = async () => {
    setHistoryLoading(true);
    setSummaryLoading(true);

    const [historyResult, summaryResult] = await Promise.allSettled([
      fetchAnalysisHistory(),
      fetchAnalysisSummary(),
    ]);

    if (historyResult.status === "fulfilled") {
      setHistory(historyResult.value.items ?? []);
    } else {
      setHistory([]);
    }

    if (summaryResult.status === "fulfilled") {
      setSummary(summaryResult.value.summary ?? null);
    } else {
      setSummary(null);
    }

    setHistoryLoading(false);
    setSummaryLoading(false);
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const runAnalysis = async (audioBlob) => {
    const featurePayload = await extractVoiceFeatures(audioBlob);

    if (
      featurePayload.durationSeconds < recorder.minDurationSeconds ||
      featurePayload.durationSeconds > recorder.maxDurationSeconds
    ) {
      throw new Error(
        `Use an audio sample between ${recorder.minDurationSeconds} and ${recorder.maxDurationSeconds} seconds.`,
      );
    }

    return analyzeVoice({
      ...featurePayload,
      clientMeta: {
        submittedAt: new Date().toISOString(),
        app: "Vocal Stress Lens",
        sourceType: recorder.sourceType,
        fileName: recorder.fileName,
      },
    });
  };

  const handleAnalyze = async () => {
    if (!recorder.audioBlob) {
      setAnalysisError("Record a voice sample before analyzing.");
      return;
    }

    if (!recorder.hasReachedMinimumDuration) {
      setAnalysisError(
        `Record at least ${recorder.minDurationSeconds} seconds before analysis.`,
      );
      return;
    }

    try {
      recorder.clearError();
      setAnalysisError("");
      setIsAnalyzing(true);

      const response = await runAnalysis(recorder.audioBlob);
      setAnalysis(response.item);
      await loadDashboard();
    } catch (error) {
      setAnalysisError(
        error instanceof Error ? error.message : "Stress analysis failed.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    recorder.resetRecording();
    setAnalysis(null);
    setAnalysisError("");
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];

    if (file) {
      setAnalysis(null);
      setAnalysisError("");
      await recorder.loadAudioFile(file);
    }

    event.target.value = "";
  };

  const handleExport = () => {
    if (analysis) {
      exportAnalysisReport(analysis, summary);
    }
  };

  const handleHistorySelect = (item) => {
    setAnalysis(item);
    setAnalysisError("");
  };

  return (
    <main className="app-shell">
      <section className="hero-banner">
        <div className="hero-copy">
          <span className="eyebrow">MERN + Voice AI</span>
          <h1>Vocal Stress Lens</h1>
          <p>
            A non-intrusive voice screening platform that captures speech,
            extracts stress-linked acoustic features, and explains the result in
            plain language.
          </p>
        </div>

        <div className="hero-stats">
          <div>
            <span>Input</span>
            <strong>Microphone voice sample</strong>
          </div>
          <div>
            <span>Features</span>
            <strong>MFCC, pitch, energy, ZCR</strong>
          </div>
          <div>
            <span>Output</span>
            <strong>Stress score + explanations</strong>
          </div>
        </div>
      </section>

      <ProjectOverview />
      <SummaryPanel isLoading={summaryLoading} summary={summary} />

      <section className="workspace-grid">
        <RecorderPanel
          audioUrl={recorder.audioUrl}
          durationSeconds={recorder.durationSeconds}
          fileName={recorder.fileName}
          hasReachedMinimumDuration={recorder.hasReachedMinimumDuration}
          isAnalyzing={isAnalyzing}
          isRecording={recorder.isRecording}
          isSupported={recorder.isSupported}
          maxDurationSeconds={recorder.maxDurationSeconds}
          minDurationSeconds={recorder.minDurationSeconds}
          onAnalyze={handleAnalyze}
          onFileSelected={handleFileSelected}
          onReset={handleReset}
          onStart={recorder.startRecording}
          onStop={recorder.stopRecording}
          recordingError={recorder.error}
          sourceType={recorder.sourceType}
        />

        <ResultsPanel
          analysis={analysis}
          error={analysisError}
          isAnalyzing={isAnalyzing}
          onExport={handleExport}
        />
      </section>

      <HistoryPanel
        history={history}
        isLoading={historyLoading}
        onSelect={handleHistorySelect}
        selectedAnalysisId={analysis?._id}
      />
    </main>
  );
}

export default App;
