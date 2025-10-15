export interface Player {
  id: string;
  username: string;
  socketId: string;
  wins: number;
  losses: number;
  draws: number;
  symbol?: 'X' | 'O';
}

export interface Game {
  id: string;
  players: [Player, Player] | [];
  board: string[];
  currentPlayer: 'X' | 'O' | null;
  status: 'waiting' | 'playing' | 'finished';
  winner: 'X' | 'O' | 'draw' | null;
  createdAt: Date;
  finishedAt?: Date;
}

export interface Move {
  position: number;
  player: 'X' | 'O';
  timestamp: Date;
}

export interface GameStats {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export type GameEvent = 
  | 'join_queue'
  | 'leave_queue'
  | 'game_created'
  | 'game_joined'
  | 'player_move'
  | 'game_over'
  | 'player_disconnected'
  | 'reconnect'
  | 'error';

export interface SocketData {
  playerId: string;
  username: string;
  gameId?: string;
}

