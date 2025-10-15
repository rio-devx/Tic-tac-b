import dotenv from 'dotenv';

dotenv.config();

export const NODE_ENV = process.env.NODE_ENV ?? 'development';
export const PORT = Number(process.env.PORT ?? 4000);
export const MONGODB_URI = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/nexopport';
export const LOG_LEVEL = process.env.LOG_LEVEL ?? (NODE_ENV === 'production' ? 'combined' : 'dev');
export const CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:3000';
