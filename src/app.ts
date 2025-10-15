import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { createRequire } from 'module';

import { LOG_LEVEL } from './config/env.js';
import { notFoundHandler } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { RegisterRoutes } from './routes/routes.js';
import { gameRoutes } from './routes/gameRoutes.js';

const require = createRequire(import.meta.url);
const swaggerDocument = require('./swagger/swagger.json');

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(morgan(LOG_LEVEL));

  RegisterRoutes(app);
  
  // Game routes
  app.use('/api/games', gameRoutes);

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
