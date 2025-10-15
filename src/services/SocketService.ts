import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { GameManager } from './GameManager.js';
import { Player } from '../types/game.js';

export class SocketService {
  private io: SocketIOServer;
  private gameManager: GameManager;

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.CLIENT_URL || "https://localhost:3000",
        methods: ["GET", "POST"]
      }
    });
    this.gameManager = GameManager.getInstance();
    
    // Set up callback for game creation
    this.gameManager.setGameCreatedCallback((gameId: string) => {
      this.notifyGameStarted(gameId);
    });
    
    this.setupSocketHandlers();
  }

  private setupSocketHandlers(): void {
    this.io.on('connection', (socket) => {
      console.log(`Player connected: ${socket.id}`);

      // Join queue
      socket.on('join_queue', async (data: { username: string }) => {
        try {
          // Record username on the socket for future logs
          socket.data.username = data.username;

          const player: Player = {
            id: socket.id,
            username: data.username,
            socketId: socket.id,
            wins: 0,
            losses: 0,
            draws: 0
          };

          await this.gameManager.addPlayerToQueue(player);
          console.log(`Player connected: ${data.username} (${socket.id})`);
          socket.emit('queue_joined', { message: 'Joined matchmaking queue' });
        } catch (error) {
          socket.emit('error', { message: 'Failed to join queue' });
        }
      });

      // Leave queue
      socket.on('leave_queue', () => {
        this.gameManager.removePlayerFromQueue(socket.id);
        socket.emit('queue_left', { message: 'Left matchmaking queue' });
      });


      // Make move
      socket.on('make_move', async (data: { gameId: string; position: number }) => {
        try {
          const result = await this.gameManager.makeMove(data.gameId, socket.id, data.position);
          
          if (result.success && result.game) {
            const game = result.game!;
            console.log(`Move made by ${socket.id} at position ${data.position} in game ${data.gameId}`);
            console.log(`Updated board:`, game.board);
            console.log(`Current player: ${game.currentPlayer}`);
            
            const currentPlayerInfo = game.players.find(p => p.symbol === game.currentPlayer) || null;
            const nextPlayerSymbol = game.currentPlayer;
            const nextPlayerInfo = game.players.find(p => p.symbol === nextPlayerSymbol) || null;

            // Attempt to compute lastMove if available from DB/in-memory game
            const lastMove = {
              position: data.position,
              player: (result.game.board[data.position] || nextPlayerSymbol) as 'X' | 'O'
            };

            // Broadcast move to both players
            game.players.forEach(player => {
              console.log(`Broadcasting move to player ${player.username} (${player.socketId})`);
              this.io.to(player.socketId).emit('move_made', {
                gameId: data.gameId,
                position: data.position,
                board: game.board,
                currentPlayer: game.currentPlayer,
                winner: game.winner,
                status: game.status,
                currentPlayerInfo,
                nextPlayerInfo,
                lastMove
              });
            });

            // If game is finished, broadcast final result
            if (game.status === 'finished') {
              game.players.forEach(player => {
                this.io.to(player.socketId).emit('game_finished', {
                  gameId: data.gameId,
                  winner: game.winner,
                  board: game.board
                });
              });
            }
          } else {
            socket.emit('move_error', { message: result.message });
          }
        } catch (error) {
          socket.emit('error', { message: 'Failed to make move' });
        }
      });

      // Get game state
      socket.on('get_game_state', (gameId: string) => {
        const game = this.gameManager.getGame(gameId);
        if (game) {
          const currentPlayerInfo = game.players.find(p => p.symbol === game.currentPlayer) || null;
          const nextSymbol = game.currentPlayer;
          const nextPlayerInfo = game.players.find(p => p.symbol === nextSymbol) || null;
          socket.emit('game_state', {
            gameId,
            players: game.players,
            board: game.board,
            currentPlayer: game.currentPlayer,
            status: game.status,
            winner: game.winner,
            currentPlayerInfo,
            nextPlayerInfo
          });
        } else {
          socket.emit('error', { message: 'Game not found' });
        }
      });

      // Disconnect
      socket.on('disconnect', () => {
        const displayName = socket.data?.username ? `${socket.data.username} (${socket.id})` : socket.id;
        console.log(`Player disconnected: ${displayName}`);
        
        // Remove from queue
        this.gameManager.removePlayerFromQueue(socket.id);
        
        // Handle game disconnection
        // Find active game for this player
        for (const [gameId, game] of this.gameManager['activeGames'].entries()) {
          const player = game.players.find(p => p.id === socket.id);
          if (player) {
            // Notify other player
            const otherPlayer = game.players.find(p => p.id !== socket.id);
            if (otherPlayer) {
              this.io.to(otherPlayer.socketId).emit('opponent_disconnected', {
                gameId,
                message: 'Your opponent disconnected'
              });
            }
            
            // Remove player from game
            this.gameManager.removePlayerFromGame(gameId, socket.id);
            break;
          }
        }
      });

      // Reconnect
      socket.on('reconnect', async (data: { username: string; gameId?: string }) => {
        try {
          socket.data.username = data.username;
          if (data.gameId) {
            const game = this.gameManager.getGame(data.gameId);
            if (game) {
              // Update socket ID for the player
              const player = game.players.find(p => p.username === data.username);
              if (player) {
                player.socketId = socket.id;
                player.id = socket.id;
                
                socket.emit('reconnected', {
                  gameId: data.gameId,
                  game: game
                });
              }
            }
          } else {
            // Rejoin queue
            const player: Player = {
              id: socket.id,
              username: data.username,
              socketId: socket.id,
              wins: 0,
              losses: 0,
              draws: 0
            };
            
            await this.gameManager.addPlayerToQueue(player);
            socket.emit('queue_rejoined', { message: 'Rejoined matchmaking queue' });
          }
        } catch (error) {
          socket.emit('error', { message: 'Failed to reconnect' });
        }
      });
    });
  }

  // Notify players that a game has started
  private notifyGameStarted(gameId: string): void {
    const game = this.gameManager.getGame(gameId);
    if (game) {
      console.log(`Notifying players about game start: ${gameId}`);
      game.players.forEach(player => {
        const currentPlayerInfo = game.players.find(p => p.symbol === game.currentPlayer) || null;
        const nextSymbol = game.currentPlayer;
        const nextPlayerInfo = game.players.find(p => p.symbol === nextSymbol) || null;
        this.io.to(player.socketId).emit('game_started', {
          gameId,
          players: game.players,
          currentPlayer: game.currentPlayer,
          board: game.board,
          status: game.status,
          winner: game.winner,
          currentPlayerInfo,
          nextPlayerInfo,
          lastMove: null
        });
      });
    }
  }

  // Method to create and start a game
  public async createGame(player1: Player, player2: Player): Promise<string> {
    const gameId = await this.gameManager.createGame(player1, player2);
    
    // Notify both players
    this.notifyGameStarted(gameId);
    
    return gameId;
  }

  // Get Socket.IO instance
  public getIO(): SocketIOServer {
    return this.io;
  }
}
