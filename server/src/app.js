import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import analysisRoutes from "./routes/analysisRoutes.js";

const app = express();
const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFilePath);
const clientDistPath = path.resolve(currentDirectory, "../../client/dist");

function isOriginAllowed(origin) {
  const configuredOrigins = process.env.CLIENT_ORIGIN;

  if (!configuredOrigins) {
    return true;
  }

  const allowedOrigins = configuredOrigins.split(",").map((item) => item.trim());

  return !origin || allowedOrigins.includes(origin);
}

app.use((request, response, next) => {
  const origin = request.headers.origin;

  if (!isOriginAllowed(origin)) {
    response.status(403).json({
      message: "Origin not allowed",
    });
    return;
  }

  if (origin) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Vary", "Origin");
  }

  response.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  );
  response.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization",
  );

  if (request.method === "OPTIONS") {
    response.status(204).end();
    return;
  }

  next();
});

app.use((request, response, next) => {
  const startedAt = Date.now();

  response.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    console.info(
      `${request.method} ${request.originalUrl} ${response.statusCode} ${durationMs}ms`,
    );
  });

  next();
});

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_request, response) => {
  response.json({
    status: "ok",
    service: "voice-stress-server",
  });
});

app.use("/api/analyses", analysisRoutes);

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));

  app.get("*", (request, response, next) => {
    if (request.path.startsWith("/api")) {
      next();
      return;
    }

    response.sendFile(path.join(clientDistPath, "index.html"));
  });
}

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({
    message: error.message || "Internal server error",
  });
});

export default app;
