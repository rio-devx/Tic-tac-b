import { Game, IGame } from '../models/Game.js';
import { Player, IPlayer } from '../models/Player.js';
import { Player as PlayerType, Game as GameType, Move } from '../types/game.js';

export class GameManager {
  private static instance: GameManager;
  private activeGames: Map<string, GameType> = new Map();
  private playerQueue: PlayerType[] = [];
  private gameCreatedCallback?: (gameId: string) => void;

  private constructor() {}

  public static getInstance(): GameManager {
    if (!GameManager.instance) {
      GameManager.instance = new GameManager();
    }
    return GameManager.instance;
  }


  public setGameCreatedCallback(callback: (gameId: string) => void): void {
    this.gameCreatedCallback = callback;
  }

  // Create or update player in database
  private async createOrUpdatePlayer(player: PlayerType): Promise<void> {
    try {
      await Player.findOneAndUpdate(
        { username: player.username },
        { 
          username: player.username,
          lastActiveAt: new Date()
        },
        { 
          upsert: true,
          new: true
        }
      );
      console.log(`Player ${player.username} created/updated in database`);
    } catch (error) {
      console.error(`Failed to create/update player ${player.username}:`, error);
      throw error;
    }
  }

  // Add player to matchmaking queue
  public async addPlayerToQueue(player: PlayerType): Promise<void> {
    // Create or update player in database
    await this.createOrUpdatePlayer(player);

    // Remove player if already in queue
    this.playerQueue = this.playerQueue.filter(p => p.id !== player.id);
    this.playerQueue.push(player);

    console.log(`Player ${player.username} joined queue. Queue size: ${this.playerQueue.length}`);
    console.log('Current queue:', this.playerQueue.map(p => p.username));

    // Try to match players
    await this.tryMatchPlayers();
  }

  // Remove player from queue
  public removePlayerFromQueue(playerId: string): void {
    this.playerQueue = this.playerQueue.filter(p => p.id !== playerId);
    console.log(`Player ${playerId} left queue. Queue size: ${this.playerQueue.length}`);
  }

  // Try to match players in queue
  private async tryMatchPlayers(): Promise<void> {
    console.log(`Trying to match players. Queue size: ${this.playerQueue.length}`);
    
    if (this.playerQueue.length >= 2) {
      const player1 = this.playerQueue.shift()!;
      const player2 = this.playerQueue.shift()!;
      
      console.log(`Matching players: ${player1.username} vs ${player2.username}`);
      
      const gameId = await this.createGame(player1, player2);
      
      // Notify that a game was created
      if (this.gameCreatedCallback) {
        console.log(`Calling game created callback for game: ${gameId}`);
        this.gameCreatedCallback(gameId);
      }
    }
  }

  // Create a new game
  public async createGame(player1: PlayerType, player2: PlayerType): Promise<string> {
    const gameId = this.generateGameId();
    
    // Assign symbols explicitly
    const player1WithSymbol = { ...player1, symbol: 'X' as 'X' | 'O' };
    const player2WithSymbol = { ...player2, symbol: 'O' as 'X' | 'O' };
    
    const game: GameType = {
      id: gameId,
      players: [player1WithSymbol, player2WithSymbol],
      board: Array(9).fill(''),
      currentPlayer: 'X',
      status: 'playing',
      winner: null,
      createdAt: new Date()
    };

    console.log(`Game ${gameId} created:`);
    console.log(`- Player 1: ${player1.username} (${player1.id}) = X`);
    console.log(`- Player 2: ${player2.username} (${player2.id}) = O`);
    console.log(`- Current player: ${game.currentPlayer}`);

    this.activeGames.set(gameId, game);

    // Save to database
    const dbGame = new Game({
      gameId: gameId,
      players: [
        { id: player1.id, username: player1.username, symbol: 'X' },
        { id: player2.id, username: player2.username, symbol: 'O' }
      ],
      board: game.board,
      currentPlayer: game.currentPlayer,
      status: game.status,
      winner: game.winner,
      createdAt: game.createdAt
    });

    await dbGame.save();

    console.log(`Game ${gameId} created between ${player1.username} and ${player2.username}`);
    return gameId;
  }

  // Make a move in the game
  public async makeMove(gameId: string, playerId: string, position: number): Promise<{ success: boolean; game?: GameType; message?: string }> {
    const game = this.activeGames.get(gameId);
    if (!game) {
      return { success: false, message: 'Game not found' };
    }

    if (game.status !== 'playing') {
      return { success: false, message: 'Game is not active' };
    }

    if (game.board[position] !== '') {
      return { success: false, message: 'Position already occupied' };
    }

    // Find player and use explicit symbol
    const player = game.players.find(p => p.id === playerId);
    if (!player) {
      return { success: false, message: 'Player not in this game' };
    }

    const playerSymbol = player.symbol;
    if (!playerSymbol) {
      console.log(`Player ${player.username} has no symbol assigned`);
      return { success: false, message: 'Player symbol not assigned' };
    }
    
    console.log(`Player ${player.username} (${playerId}) trying to make move as ${playerSymbol}`);
    console.log(`Current player should be: ${game.currentPlayer}`);
    console.log(`Game players:`, game.players.map(p => ({ username: p.username, id: p.id, symbol: p.symbol })));
    
    if (game.currentPlayer !== playerSymbol) {
      console.log(`Turn validation failed: expected ${game.currentPlayer}, got ${playerSymbol}`);
      return { success: false, message: `Not your turn. Current player is ${game.currentPlayer}` };
    }

    // Make the move
    game.board[position] = playerSymbol;
    
    // Check for win or draw
    const result = this.checkGameResult(game.board);
    if (result.winner) {
      game.status = 'finished';
      game.winner = result.winner;
      game.finishedAt = new Date();
      
      // Update player stats
      await this.updatePlayerStats(game);
      
      // Remove from active games
      this.activeGames.delete(gameId);
    } else {
      // Switch turns
      game.currentPlayer = game.currentPlayer === 'X' ? 'O' : 'X';
    }

    // Save move to database (best-effort)
    try {
      await this.saveMoveToDatabase(gameId, position, playerSymbol);
    } catch (dbError) {
      console.warn('Non-fatal: failed to persist move to database for game', gameId, dbError);
      // Do not throw; gameplay should continue even if persistence fails
    }

    return { success: true, game };
  }

  // Check game result
  private checkGameResult(board: string[]): { winner: 'X' | 'O' | 'draw' | null } {
    const winningCombinations = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
      [0, 4, 8], [2, 4, 6] // diagonals
    ];

    for (const combination of winningCombinations) {
      const [a, b, c] = combination;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a] as 'X' | 'O' };
      }
    }

    // Check for draw
    if (board.every(cell => cell !== '')) {
      return { winner: 'draw' };
    }

    return { winner: null };
  }

  // Update player statistics
  private async updatePlayerStats(game: GameType): Promise<void> {
    if (!game.winner) return;

    if (game.winner === 'draw') {
      for (const player of game.players) {
        await Player.findOneAndUpdate(
          { username: player.username },
          { 
            $inc: { draws: 1, totalGames: 1 },
            lastActiveAt: new Date()
          },
          { upsert: true }
        );
        console.log(`Updated draw stats for ${player.username}`);
      }
      return;
    }

    const winnerSymbol = game.winner;
    const loserSymbol = winnerSymbol === 'X' ? 'O' : 'X';
    
    const winner = game.players.find(p => 
      (winnerSymbol === 'X' && game.players[0]?.id === p.id) ||
      (winnerSymbol === 'O' && game.players[1]?.id === p.id)
    );
    
    const loser = game.players.find(p => 
      (loserSymbol === 'X' && game.players[0]?.id === p.id) ||
      (loserSymbol === 'O' && game.players[1]?.id === p.id)
    );

    if (winner) {
      await Player.findOneAndUpdate(
        { username: winner.username },
        { 
          $inc: { wins: 1, totalGames: 1 },
          lastActiveAt: new Date()
        },
        { upsert: true }
      );
      console.log(`Updated win stats for ${winner.username}`);
    }

    if (loser) {
      await Player.findOneAndUpdate(
        { username: loser.username },
        { 
          $inc: { losses: 1, totalGames: 1 },
          lastActiveAt: new Date()
        },
        { upsert: true }
      );
      console.log(`Updated loss stats for ${loser.username}`);
    }
  }

  // Save move to database
  private async saveMoveToDatabase(gameId: string, position: number, player: 'X' | 'O'): Promise<void> {
    await Game.findOneAndUpdate(
      { gameId },
      { 
        $push: { 
          moves: { 
            position, 
            player, 
            timestamp: new Date() 
          } 
        },
        $set: { 
          board: this.activeGames.get(gameId)?.board,
          currentPlayer: this.activeGames.get(gameId)?.currentPlayer,
          status: this.activeGames.get(gameId)?.status,
          winner: this.activeGames.get(gameId)?.winner,
          finishedAt: this.activeGames.get(gameId)?.finishedAt
        }
      },
      { upsert: false }
    );
  }

  // Get game by ID
  public getGame(gameId: string): GameType | undefined {
    return this.activeGames.get(gameId);
  }

  // Get player from queue
  public getPlayerFromQueue(playerId: string): PlayerType | undefined {
    return this.playerQueue.find(p => p.id === playerId);
  }

  // Remove player from game
  public removePlayerFromGame(gameId: string, playerId: string): void {
    const game = this.activeGames.get(gameId);
    if (game) {
      // If game is still playing, end it and give win to other player
      if (game.status === 'playing') {
        game.status = 'finished';
        game.finishedAt = new Date();
        
        // Give win to the other player
        const otherPlayer = game.players.find(p => p.id !== playerId);
        if (otherPlayer) {
          game.winner = game.players[0]?.id === otherPlayer.id ? 'X' : 'O';
        }
      }
      
      this.activeGames.delete(gameId);
    }
  }

  // Generate unique game ID
  private generateGameId(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  // Get leaderboard
  public async getLeaderboard(limit: number = 10): Promise<IPlayer[]> {
    try {
      const players = await Player.find()
        .sort({ wins: -1, totalGames: -1 })
        .limit(limit);
      console.log(`Retrieved leaderboard with ${players.length} players`);
      return players;
    } catch (error) {
      console.error('Failed to get leaderboard:', error);
      return [];
    }
  }

  // Get all players (for debugging)
  public async getAllPlayers(): Promise<IPlayer[]> {
    try {
      const players = await Player.find().sort({ createdAt: -1 });
      console.log(`Retrieved all players: ${players.length} total`);
      players.forEach(player => {
        console.log(`- ${player.username}: ${player.wins}W/${player.losses}L/${player.draws}D (${player.totalGames} games)`);
      });
      return players;
    } catch (error) {
      console.error('Failed to get all players:', error);
      return [];
    }
  }

  // Get player stats
  public async getPlayerStats(username: string): Promise<IPlayer | null> {
    try {
      const player = await Player.findOne({ username });
      if (player) {
        console.log(`Retrieved stats for ${username}:`, {
          wins: player.wins,
          losses: player.losses,
          draws: player.draws,
          totalGames: player.totalGames
        });
      } else {
        console.log(`No stats found for ${username}`);
      }
      return player;
    } catch (error) {
      console.error(`Failed to get stats for ${username}:`, error);
      return null;
    }
  }
}
