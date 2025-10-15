import mongoose, { Schema, Document } from 'mongoose';

export interface IPlayer extends Document {
  username: string;
  wins: number;
  losses: number;
  draws: number;
  totalGames: number;
  createdAt: Date;
  lastActiveAt: Date;
}

const PlayerSchema = new Schema<IPlayer>({
  username: { type: String, required: true, unique: true },
  wins: { type: Number, default: 0 },
  losses: { type: Number, default: 0 },
  draws: { type: Number, default: 0 },
  totalGames: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  lastActiveAt: { type: Date, default: Date.now }
}, { versionKey: false });

// Indexes for leaderboard and lookups
PlayerSchema.index({ wins: -1, totalGames: -1 });
PlayerSchema.index({ lastActiveAt: -1 });

PlayerSchema.virtual('winRate').get(function() {
  if (this.totalGames === 0) return 0;
  return (this.wins / this.totalGames) * 100;
});

PlayerSchema.set('toJSON', { virtuals: true });
PlayerSchema.set('toObject', { virtuals: true });

export const Player = mongoose.model<IPlayer>('Player', PlayerSchema);
