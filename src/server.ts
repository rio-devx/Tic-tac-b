import { createServer } from 'http';

import { createApp } from './app.js';
import { PORT } from './config/env.js';
import { connectToDatabase } from './config/db.js';
import { SocketService } from './services/SocketService.js';

async function bootstrap() {
  await connectToDatabase();

  const app = createApp();
  const server = createServer(app);

  // Initialize Socket.IO
  const socketService = new SocketService(server);

  server.listen(PORT, () => {
    console.log(`Server started on http://localhost:${PORT}`);

    // console.log(`Number of clients connected: ${socketService.getIO().engine.handleUpgrade}`);
    console.log(`Socket.IO server ready for connections`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start application', error);
  process.exit(1);
});
