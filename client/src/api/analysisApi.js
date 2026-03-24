const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
      ...options,
    });
  } catch (error) {
    throw new Error(
      `Cannot reach the stress-analysis API. Open the app from http://localhost:5173 and make sure the backend is running.`,
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message ?? "Request failed");
  }

  return data;
}

export function analyzeVoice(payload) {
  return request("/analyses/analyze", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchAnalysisHistory() {
  return request("/analyses");
}

export function fetchAnalysisSummary() {
  return request("/analyses/summary");
}
