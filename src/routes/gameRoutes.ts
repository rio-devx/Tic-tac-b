import { Router } from 'express';
import { GameController } from '../controllers/GameController.js';

const router = Router();
const gameController = new GameController();

// Game routes
router.get('/leaderboard', gameController.getLeaderboard.bind(gameController));
// Removed debug route: get all players
router.get('/players/:username/stats', gameController.getPlayerStats.bind(gameController));
router.post('/players', gameController.createPlayer.bind(gameController));
router.get('/players/:username/history', gameController.getGameHistory.bind(gameController));

export { router as gameRoutes };
