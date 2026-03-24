import mongoose from "mongoose";

let databaseReady = false;

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn("MONGODB_URI is not set. Running without persistence.");
    databaseReady = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    databaseReady = true;
    console.info("MongoDB connected");
    return true;
  } catch (error) {
    databaseReady = false;
    console.warn(`MongoDB connection failed: ${error.message}`);
    return false;
  }
}

export function isDatabaseReady() {
  return databaseReady && mongoose.connection.readyState === 1;
}

