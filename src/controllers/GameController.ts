import { Request, Response } from 'express';
import { GameManager } from '../services/GameManager.js';
import { Player } from '../models/Player.js';

export class GameController {
  private gameManager: GameManager;

  constructor() {
    this.gameManager = GameManager.getInstance();
  }

  // Get leaderboard
  public async getLeaderboard(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const leaderboard = await this.gameManager.getLeaderboard(limit);
      
      res.json({
        success: true,
        data: leaderboard
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch leaderboard',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Get all players (for debugging)
  public async getAllPlayers(req: Request, res: Response): Promise<void> {
    try {
      const players = await this.gameManager.getAllPlayers();
      
      res.json({
        success: true,
        data: players
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch players',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Get player stats
  public async getPlayerStats(req: Request, res: Response): Promise<void> {
    try {
      const { username } = req.params;
      const stats = await this.gameManager.getPlayerStats(username);
      
      if (!stats) {
        res.status(404).json({
          success: false,
          message: 'Player not found'
        });
        return;
      }

      res.json({
        success: true,
        data: {
          username: stats.username,
          wins: stats.wins,
          losses: stats.losses,
          draws: stats.draws,
          totalGames: stats.totalGames,
          winRate: stats.totalGames > 0 ? (stats.wins / stats.totalGames) * 100 : 0
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch player stats',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Create or update player
  public async createPlayer(req: Request, res: Response): Promise<void> {
    try {
      const { username } = req.body;
      
      if (!username) {
        res.status(400).json({
          success: false,
          message: 'Username is required'
        });
        return;
      }

      const player = await Player.findOneAndUpdate(
        { username },
        { 
          username,
          lastActiveAt: new Date()
        },
        { 
          upsert: true, 
          new: true 
        }
      );

      res.json({
        success: true,
        data: {
          id: player._id,
          username: player.username,
          wins: player.wins,
          losses: player.losses,
          draws: player.draws,
          totalGames: player.totalGames,
          winRate: player.totalGames > 0 ? (player.wins / player.totalGames) * 100 : 0
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to create/update player',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Get game history for a player
  public async getGameHistory(req: Request, res: Response): Promise<void> {
    try {
      const { username } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip = (page - 1) * limit;

      // Not implemented yet: remove placeholder response and indicate proper status
      res.status(501).json({
        success: false,
        message: 'Game history endpoint not implemented yet'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch game history',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}
