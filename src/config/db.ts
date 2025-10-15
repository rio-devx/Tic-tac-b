import mongoose from 'mongoose';

import { MONGODB_URI } from './env.js';

export async function connectToDatabase(): Promise<void> {
  const connection = await mongoose.connect(MONGODB_URI);
  const { name, host, port } = connection.connection;
  console.log(`MongoDB connected: ${name} at ${host}:${port}`);
}

export async function disconnectFromDatabase(): Promise<void> {
  await mongoose.disconnect();
}
