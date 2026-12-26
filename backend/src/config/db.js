import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connects Mongoose to the configured MongoDB instance.
 *
 * @returns {Promise<typeof mongoose>}
 * @throws {Error} When MongoDB cannot be reached.
 */
export async function connectDB() {
  await mongoose.connect(env.MONGODB_URI);
  console.log('Connected to MongoDB.');
  return mongoose;
}
