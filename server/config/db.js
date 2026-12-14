import mongoose from 'mongoose';

/**
 * Connects Mongoose to MongoDB using MONGODB_URI from the environment.
 * The URI is never logged because it contains credentials.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Copy server/.env.example to server/.env and add your MongoDB connection string.'
    );
  }
  // Give up after 10 s (default is 30 s) if no MongoDB server can be reached,
  // e.g. when this computer's IP is not in the Atlas Network Access list.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
  return mongoose.connection;
}
