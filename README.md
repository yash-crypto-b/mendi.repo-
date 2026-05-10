# Mendi

Mendi is a Devin-style coding assistant for non-technical users. Users sign in with GitHub, choose a repository, describe a change, review a generated diff, commit the files to a new branch, and open a pull request.

## Getting Started

1. Copy the example environment files:

   ```bash
   cp .env.example .env
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

2. Fill in your secrets in the local `.env` files. Do not commit real secrets.

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

The React app runs on `http://localhost:5173` and the Express API runs on `http://localhost:3000`.

## Environment

Secrets are read from environment variables only. Keep `.env` local and use your host's secret store in production.

Required for full functionality:

- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`
- `SESSION_SECRET`

## Database

Run `database/schema.sql` in Supabase SQL editor to create the starter tables.

## Notes

- GitHub OAuth requests `repo`, `user:email`, and `read:user` scopes so Mendi can list and write repository contents.
- User-provided OpenAI keys are currently stored in the server session for the local scaffold. For production, encrypt them before storing in Supabase.
- The commit endpoint creates a branch and writes file contents sequentially to avoid GitHub content API conflicts.
