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
  await mongoose.connect(uri);
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
  return mongoose.connection;
}
