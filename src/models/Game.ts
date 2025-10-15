import mongoose, { Schema, Document } from 'mongoose';

export interface IGame extends Document {
  gameId: string;
  players: Array<{
    id: string;
    username: string;
    symbol: 'X' | 'O';
  }>;
  board: string[];
  currentPlayer: 'X' | 'O' | null;
  status: 'waiting' | 'playing' | 'finished';
  winner: 'X' | 'O' | 'draw' | null;
  moves: Array<{
    position: number;
    player: 'X' | 'O';
    timestamp: Date;
  }>;
  createdAt: Date;
  finishedAt?: Date;
}

const GameSchema = new Schema<IGame>({
  gameId: { type: String, required: true, unique: true, index: true },
  players: [{
    id: { type: String, required: true },
    username: { type: String, required: true },
    symbol: { type: String, enum: ['X', 'O'], required: true }
  }],
  board: { type: [String], default: () => Array(9).fill('') },
  currentPlayer: { type: String, enum: ['X', 'O', null], default: 'X' },
  status: { type: String, enum: ['waiting', 'playing', 'finished'], default: 'waiting' },
  winner: { type: String, enum: ['X', 'O', 'draw', null], default: null },
  moves: [{
    position: { type: Number, required: true },
    player: { type: String, enum: ['X', 'O'], required: true },
    timestamp: { type: Date, default: Date.now }
  }],
  createdAt: { type: Date, default: Date.now },
  finishedAt: { type: Date }
}, { versionKey: false });

// Helpful indexes for common queries
GameSchema.index({ status: 1, createdAt: -1 });
GameSchema.index({ createdAt: -1 });
GameSchema.index({ 'players.username': 1 });


GameSchema.methods.finishGame = function (winner: 'X' | 'O' | 'draw') {
  this.status = 'finished';
  this.winner = winner;
  this.finishedAt = new Date();
  return this.save();
};
export const Game = mongoose.model<IGame>('Game', GameSchema);


