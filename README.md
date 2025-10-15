## NexOpport Backend

Node.js + Express + TypeScript + MongoDB (Mongoose)

### Setup

1. Copy `.env.example` to `.env` and adjust values.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run in development:
   ```bash
   npm run dev
   ```
4. Build and start:
   ```bash
   npm run build && npm start
   ```

### Health Check

GET `/health` returns `{ status: "ok" }` when the server and DB (if connected) are healthy.

How to use:
Lint: npm run lint (fix: npm run lint:fix)
Format: npm run format
Typecheck: npm run typecheck
Pre-commit runs lint-staged automatically.
Lint / fix / format / typecheck:
npm run lint
npm run lint:fix
npm run format
npm run typecheck
