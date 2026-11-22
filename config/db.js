const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/krishimitra';

let isConnected = false;

async function connectDB() {
  if (isConnected) return;
  try {
    const conn = await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000
    });
    isConnected = true;
    console.log(`[MongoDB] Connected to database: ${conn.connection.name} @ ${conn.connection.host}:${conn.connection.port}`);
  } catch (error) {
    console.warn(`[MongoDB Warning] Direct MongoDB connection failed: ${error.message}`);
    console.warn(`[MongoDB Warning] Operating with in-memory / fallback database mode.`);
  }
}

module.exports = { connectDB, getIsConnected: () => isConnected };
