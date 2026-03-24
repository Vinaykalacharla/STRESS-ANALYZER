# Vocal Stress Lens

Vocal Stress Lens is a MERN-stack project for explainable mental-stress screening using short voice samples. The user records 10 to 20 seconds of speech, the React frontend extracts acoustic features such as MFCC, pitch variation, energy, and zero crossing rate using browser Web Audio APIs and in-project JavaScript, and the Express backend returns an explainable stress score with suggestions and history storage in MongoDB.

## Objective

- Detect mental stress using voice signals
- Avoid questionnaires and wearable devices
- Use AI for fast and non-intrusive screening
- Provide explainable and understandable results

## Key Features

- Browser microphone recording with a 10 to 20 second capture window
- Audio upload fallback for prerecorded samples
- Frontend preprocessing with noise gating and peak normalization
- Acoustic feature extraction using in-project MFCC, pitch variation, energy, and zero crossing rate logic
- Explainable stress scoring with feature-level contributors
- Dashboard analytics with trend, average score, and recurring driver insights
- Report export for the latest screening result
- MongoDB-backed analysis history with in-memory fallback when MongoDB is unavailable
- MERN architecture with React frontend, Express API, and Mongoose models
- No separate Python, ML microservice, or third-party audio-analysis runtime

## Model Approach

This repository ships with an explainable screening baseline that uses extracted voice features to score stress likelihood. It is structured so a trained CNN-LSTM model can replace the baseline scorer later without changing the user-facing workflow.

- CNN role: learn local speech-pattern signatures from feature windows
- LSTM role: capture time-based variation across the full utterance
- Current implementation: explainable scoring baseline for demo and academic presentation readiness
- Future extension: plug in a trained deep-learning model from emotional-speech datasets

## Project Structure

```text
.
|-- client/
|   |-- src/
|   |   |-- api/
|   |   |-- components/
|   |   |-- hooks/
|   |   `-- utils/
|-- server/
|   `-- src/
|       |-- config/
|       |-- controllers/
|       |-- models/
|       |-- routes/
|       `-- services/
`-- package.json
```

## Tech Stack

- MongoDB with Mongoose
- Express.js
- React + Vite
- Node.js

## MERN Scope

The application logic stays inside the MERN stack:

- MongoDB stores analysis history
- Express exposes the API
- React handles recording and presentation
- Node runs the backend and workspace scripts

Frontend build tooling such as Vite is used only to run and bundle the React app. The voice feature extraction itself is implemented in project code instead of relying on a third-party audio-analysis runtime package.

## Run Locally

1. Install dependencies:

```bash
npm install
```

2. Configure environment files:

```bash
copy client\\.env.example client\\.env
copy server\\.env.example server\\.env
```

3. Make sure MongoDB is running locally or update `server/.env` with your Atlas connection string.

4. Start the development servers:

```bash
npm run dev
```

5. Open the React app at [http://localhost:5173](http://localhost:5173).

## API Endpoints

- `GET /api/health` - health check
- `GET /api/analyses` - recent stored screenings
- `GET /api/analyses/summary` - dashboard aggregates and trend metrics
- `POST /api/analyses/analyze` - submit extracted voice features for explainable scoring

## Applications

- Student stress monitoring
- Employee wellness programs
- Call center stress analysis
- Telemedicine and mental health screening

## Advantages

- Non-intrusive and fast
- No wearable devices needed
- Real-time stress detection
- Easy to use and scalable

## Limitations

- Depends on microphone quality
- Sensitive to background noise
- Accuracy varies between individuals
- Needs more real-world training data
- Current repository uses an explainable baseline instead of a trained production CNN-LSTM model

## Notes

- If `server/.env` is missing, the Node server still starts and uses defaults.
- If `MONGODB_URI` is not configured or MongoDB is not running, the app works without persistence and returns an empty history list.

## Future Scope

- Mobile application development
- Multilingual stress detection
- Combined emotion and stress analysis
- Integration with wearable devices
- Deep-learning model training on curated speech datasets
