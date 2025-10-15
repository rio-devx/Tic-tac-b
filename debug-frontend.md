# Frontend Debug Guide

## Issue: Players can't play the game

The frontend is not working properly. Here's how to debug and fix the issue:

## Step 1: Check Browser Console

1. Open browser developer tools (F12)
2. Go to Console tab
3. Look for error messages or debug logs

## Step 2: Use Debug Panel

1. Start the application:
   ```bash
   cd frontend
   npm run dev
   ```

2. Open http://localhost:3000
3. Click on "Debug" tab
4. Enter a username and click "Join Queue"
5. Watch the debug logs in real-time

## Step 3: Check Backend Logs

1. In the backend terminal, look for:
   ```
   Player [username] created/updated in database
   Player [username] joined queue. Queue size: 1
   Matching players: [player1] vs [player2]
   Game [gameId] created between [player1] and [player2]
   Notifying players about game start: [gameId]
   ```

## Step 4: Common Issues and Solutions

### Issue 1: Player not found in game data
**Symptoms:** Console shows "Player not found in game data!"
**Solution:** Check if username matches exactly between frontend and backend

### Issue 2: Game board shows loading forever
**Symptoms:** Game board shows "Loading game data..." indefinitely
**Solution:** Check if player object is properly set with correct username

### Issue 3: Socket connection fails
**Symptoms:** Debug panel shows "Disconnected"
**Solution:** Check if backend is running on correct port (4000)

### Issue 4: No game start event received
**Symptoms:** Player joins queue but game never starts
**Solution:** Check if two players are joining the queue

## Step 5: Manual Testing

1. **Open two browser windows:**
   - Window 1: http://localhost:3000 (Player 1)
   - Window 2: http://localhost:3000 (Player 2)

2. **Use Debug Panel in both windows:**
   - Enter different usernames
   - Click "Join Queue"
   - Watch debug logs

3. **Expected Flow:**
   ```
   [Time] Socket connected
   [Time] Joining queue with username: Player1
   [Time] Queue joined: {"message":"Joined matchmaking queue"}
   [Time] Game started: {"gameId":"...","players":[...],...}
   [Time] Player updated: {"id":"...","username":"Player1",...}
   ```

## Step 6: Database Verification

Check if players are being created in database:
```bash
curl http://localhost:4000/api/games/players
```

## Step 7: Fix Common Issues

### Fix 1: Username Mismatch
If usernames don't match, check the `handleJoinGame` function in App.tsx

### Fix 2: Player Object Not Set
If player object is not set, check the `onGameStarted` event handler

### Fix 3: Game State Not Updated
If game state is not updated, check the `setGameState` calls

## Debug Commands

```bash
# Check backend status
curl http://localhost:4000/api/health

# Check all players
curl http://localhost:4000/api/games/players

# Check leaderboard
curl http://localhost:4000/api/games/leaderboard
```

## Expected Debug Output

When working correctly, you should see:
1. Socket connects successfully
2. Player joins queue
3. Game starts when 2 players join
4. Player data is properly set
5. Game board becomes interactive
6. Moves can be made
7. Game state updates in real-time

If any of these steps fail, check the corresponding logs and fix the issue.


