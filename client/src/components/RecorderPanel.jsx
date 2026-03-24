function RecorderPanel({
  audioUrl,
  durationSeconds,
  fileName,
  hasReachedMinimumDuration,
  isAnalyzing,
  isRecording,
  isSupported,
  maxDurationSeconds,
  minDurationSeconds,
  onAnalyze,
  onFileSelected,
  onReset,
  onStart,
  onStop,
  recordingError,
  sourceType,
}) {
  const progress = Math.min((durationSeconds / maxDurationSeconds) * 100, 100);
  const canAnalyze = Boolean(audioUrl) && hasReachedMinimumDuration && !isAnalyzing;

  return (
    <section className="glass-panel recorder-panel">
      <div className="section-heading">
        <span className="eyebrow">Live capture</span>
        <h2>Record a short speech sample</h2>
      </div>

      <p className="muted-copy">
        Speak naturally for at least {minDurationSeconds} seconds. The browser
        cleans the signal, extracts voice features, and sends only the numerical
        feature summary for scoring.
      </p>

      <div className="source-selector">
        <div className="source-badge">
          Current input: {sourceType === "upload" ? "Uploaded audio" : "Microphone"}
        </div>
        <label className="upload-button" htmlFor="audio-upload">
          Upload audio file
        </label>
        <input
          id="audio-upload"
          accept="audio/*"
          className="visually-hidden"
          onChange={onFileSelected}
          type="file"
        />
      </div>

      <div className="status-band">
        <div>
          <span className={`status-dot ${isRecording ? "recording" : "idle"}`} />
          {isRecording ? "Recording in progress" : "Recorder idle"}
        </div>
        <strong>
          {durationSeconds}s / {maxDurationSeconds}s
        </strong>
      </div>

      <div className="progress-shell" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="actions-row">
        <button
          className="primary-button"
          onClick={isRecording ? onStop : onStart}
          disabled={!isSupported || isAnalyzing}
          type="button"
        >
          {isRecording ? "Stop recording" : "Start recording"}
        </button>

        <button
          className="secondary-button"
          onClick={onAnalyze}
          disabled={!canAnalyze}
          type="button"
        >
          {isAnalyzing ? "Analyzing..." : "Analyze stress"}
        </button>

        <button
          className="ghost-button"
          onClick={onReset}
          disabled={isRecording || isAnalyzing}
          type="button"
        >
          Reset
        </button>
      </div>

      {!isSupported ? (
        <div className="notice warning">
          This browser does not expose microphone recording APIs.
        </div>
      ) : null}

      {recordingError ? <div className="notice danger">{recordingError}</div> : null}

      {audioUrl ? (
        <div className="audio-preview">
          {fileName ? <p className="muted-copy">Loaded file: {fileName}</p> : null}
          <audio controls src={audioUrl}>
            <track kind="captions" />
          </audio>
          {!hasReachedMinimumDuration ? (
            <p className="muted-copy">
              Record at least {minDurationSeconds} seconds before running the
              stress analysis.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export default RecorderPanel;
