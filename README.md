# DiaTracker Insights - Server

This repository contains the DiaTracker Insights web application backend and frontend. The application is built using Next.js, and uses a PostgreSQL database for storing user accounts and analysis reports.

## System Architecture

1. **Web App**: Built with Next.js, listening on port `9002` by default.
2. **Database**: PostgreSQL database.
3. **LLM Engine**: Can be pointed to any OpenAI-compatible API endpoint (such as a local Ollama instance or external services).

## Deployment & Hosting

For detailed instructions on how to install dependencies, configure environment variables, set up the PostgreSQL database, and run this application in a production environment, please see the **[HOSTING_GUIDE.md](./HOSTING_GUIDE.md)** included in this repository.

## Local Development

If you wish to run the application locally for development:

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment:**
   Create a `.env` file in the root of the project with the following required variables:
   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/diatracker
   NEXTAUTH_SECRET=your-secret
   NEXTAUTH_URL=http://localhost:9002
   ADMIN_SECRET=your-admin-secret
   ENCRYPTION_KEY=your-32-char-encryption-key
   
   # Optional: Configure your LLM endpoint (defaults to local Ollama if not set)
   # LLM_BASE_URL=http://localhost:11434/v1
   # LLM_MODEL=qwen2.5:14b
   ```

3. **Start Development Server:**
   ```bash
   npm run dev
   ```
   The application will be accessible at `http://localhost:9002`.
