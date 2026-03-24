import { useEffect, useMemo, useRef, useState } from "react";

const MIN_DURATION_SECONDS = 10;
const MAX_DURATION_SECONDS = 20;

function revokeUrl(url) {
  if (url) {
    URL.revokeObjectURL(url);
  }
}

export function useVoiceRecorder() {
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const intervalRef = useRef(null);
  const startTimeRef = useRef(0);
  const discardStopRef = useRef(false);

  const [isRecording, setIsRecording] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [error, setError] = useState("");
  const [sourceType, setSourceType] = useState("microphone");
  const [fileName, setFileName] = useState("");

  const isSupported = useMemo(
    () =>
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined",
    [],
  );

  const clearIntervalTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const cleanupStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const clearAudioState = () => {
    chunksRef.current = [];
    revokeUrl(audioUrl);
    setAudioBlob(null);
    setAudioUrl("");
    setDurationSeconds(0);
    setSourceType("microphone");
    setFileName("");
  };

  const clearError = () => setError("");

  const resetRecording = () => {
    clearIntervalTimer();
    cleanupStream();

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      discardStopRef.current = true;
      mediaRecorderRef.current.stop();
    }

    mediaRecorderRef.current = null;
    clearAudioState();
    setIsRecording(false);
    clearError();
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === "inactive") {
      return;
    }

    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000),
    );

    setDurationSeconds(Math.min(elapsedSeconds, MAX_DURATION_SECONDS));
    clearIntervalTimer();
    setIsRecording(false);
    mediaRecorderRef.current.stop();
  };

  const startRecording = async () => {
    if (!isSupported) {
      setError("This browser does not support microphone recording.");
      return;
    }

    try {
      resetRecording();

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      discardStopRef.current = false;
      startTimeRef.current = Date.now();
      setDurationSeconds(0);
      setIsRecording(true);
      setSourceType("microphone");
      setFileName("");

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        if (discardStopRef.current) {
          discardStopRef.current = false;
          chunksRef.current = [];
          cleanupStream();
          return;
        }

        const blob = new Blob(chunksRef.current, {
          type: mediaRecorder.mimeType || "audio/webm",
        });
        const nextUrl = URL.createObjectURL(blob);

        setAudioBlob(blob);
        setAudioUrl(nextUrl);
        cleanupStream();
      };

      mediaRecorder.start(250);

      intervalRef.current = setInterval(() => {
        const elapsedSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);
        setDurationSeconds(Math.min(elapsedSeconds, MAX_DURATION_SECONDS));

        if (elapsedSeconds >= MAX_DURATION_SECONDS) {
          stopRecording();
        }
      }, 250);
    } catch (recordingError) {
      cleanupStream();
      clearIntervalTimer();
      setIsRecording(false);
      setError(
        recordingError instanceof Error
          ? recordingError.message
          : "Microphone access failed.",
      );
    }
  };

  const readAudioDuration = async (blob) => {
    const tempUrl = URL.createObjectURL(blob);

    try {
      const duration = await new Promise((resolve) => {
        const audio = document.createElement("audio");

        audio.preload = "metadata";
        audio.onloadedmetadata = () => resolve(audio.duration);
        audio.onerror = () => resolve(0);
        audio.src = tempUrl;
      });

      return Number.isFinite(duration) ? Math.round(duration) : 0;
    } finally {
      URL.revokeObjectURL(tempUrl);
    }
  };

  const loadAudioFile = async (file) => {
    if (!file) {
      return;
    }

    if (!file.type.startsWith("audio/")) {
      setError("Select a valid audio file.");
      return;
    }

    resetRecording();

    try {
      const nextUrl = URL.createObjectURL(file);
      const nextDuration = await readAudioDuration(file);

      setAudioBlob(file);
      setAudioUrl(nextUrl);
      setDurationSeconds(nextDuration);
      setSourceType("upload");
      setFileName(file.name);
      clearError();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Audio file could not be loaded.",
      );
    }
  };

  useEffect(() => {
    return () => {
      clearIntervalTimer();
      cleanupStream();
      revokeUrl(audioUrl);
    };
  }, [audioUrl]);

  return {
    audioBlob,
    fileName,
    audioUrl,
    clearError,
    durationSeconds,
    error,
    hasReachedMinimumDuration: durationSeconds >= MIN_DURATION_SECONDS,
    isRecording,
    isSupported,
    loadAudioFile,
    maxDurationSeconds: MAX_DURATION_SECONDS,
    minDurationSeconds: MIN_DURATION_SECONDS,
    resetRecording,
    sourceType,
    startRecording,
    stopRecording,
  };
}
