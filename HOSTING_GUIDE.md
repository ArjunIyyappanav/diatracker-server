# DiaTracker Server Hosting Guide

## 1. System Requirements & Dependencies

Before beginning, ensure the server has the following installed:
- **Node.js**: v18.x or later (v20.x recommended)
- **npm**: v9.x or later (comes with Node.js)
- **PostgreSQL**: v14 or later (or an external hosted PostgreSQL database like Supabase/Neon)
- **Git**: For cloning the repository (if applicable)

## 2. Setting Up the Database

The application uses PostgreSQL. You need to create the database and run the schema setup.

### Step 2a: Create the Database
Log into your PostgreSQL instance (e.g., via `psql` or pgAdmin) and run:
```sql
CREATE DATABASE diatracker;
```

### Step 2b: Run the Schema Script
Connect to the new `diatracker` database and run the `setup-database.sql` script provided in the root directory. You can do this via command line:
```bash
psql -U your_postgres_user -d diatracker -f setup-database.sql
```
*This will create the necessary `users` and `reports` tables, Enums, and automatic timestamp triggers.*

### Step 2c: Get Your Connection Link
Your Database Connection string (URL) will look like this:
```
postgresql://<USERNAME>:<PASSWORD>@<HOST>:<PORT>/<DATABASE_NAME>
```
*Example: `postgresql://postgres:mysecretpassword@localhost:5432/diatracker`*

---

## 3. Application Installation Steps

Follow these steps to get the Next.js server running:

**1. Navigate to the project directory:**
```bash
cd /path/to/diatracker_server-main
```

**2. Install Node dependencies:**
```bash
npm install
```

**3. Configure Environment Variables:**
Create a `.env` file in the root directory and add the following keys:

```env
# Database Connection (The link you created in Step 2c)
DATABASE_URL=postgresql://user:password@localhost:5432/diatracker

# NextAuth Configuration
NEXTAUTH_SECRET=your-very-secure-random-secret-key-min-32-chars
NEXTAUTH_URL=http://your-production-domain.com # e.g., http://localhost:9002 for local

# Application Secrets
ADMIN_SECRET=your-admin-creation-secret
ENCRYPTION_KEY=your-32-character-encryption-key

# Optional: Local AI Configuration (Defaults to Ollama if omitted)
# LLM_BASE_URL=http://localhost:11434/v1
# LLM_MODEL=qwen2.5:14b
```
> **IMPORTANT**: Ensure `NEXTAUTH_SECRET` and `ENCRYPTION_KEY` are strong, random strings in production.

**4. Build the application for production:**
```bash
npm run build
```

**5. Start the production server:**
```bash
npm run start
```
*(By default, this will run on the port defined in your start script, e.g., port 9002).*

## 4. Keeping the Server Alive (Production)

For a production environment, you should use a process manager like **PM2** to keep the app running continuously and restart it if it crashes:

```bash
# Install PM2 globally
npm install -g pm2

# Start the app
pm2 start npm --name "diatracker" -- start

# Save PM2 state to restart on server reboot
pm2 save
pm2 startup
```

---

## 5. Optional: Setting up Local AI (Ollama)

If you want the application to automatically generate highly personalized, AI-driven clinical letters (instead of using the standard clinical fallbacks), you can install the **Ollama** engine natively on the server.

### Step 5a: Install Ollama
- **Linux**: Run this command in your terminal:
  ```bash
  curl -fsSL https://ollama.com/install.sh | sh
  ```
- **Windows**: Download the installer directly from [ollama.com](https://ollama.com) and run it.

### Step 5b: Start the Server and Pull the Model
Once Ollama is running in the background, you need to pull the language model into the server's memory. Open your terminal and run:
```bash
ollama pull qwen2.5:14b
```
*(Note: This model is around 9GB and requires a server with at least 16GB of RAM. If you need a lighter model for a smaller server, run `ollama pull qwen2.5:3b` instead and update the `LLM_MODEL` in your `.env` file!)*

That's it! As long as Ollama is running on the machine (which it does automatically on startup after installation), the DiaTracker Next.js app will automatically detect it and instantly upgrade the reports it generates.

---

## 6. Creating the First Admin Account

Before anyone can use the app, you need to create the very first "Admin" user. Because the application is locked down, you cannot create an admin from the regular registration page.

Once the Next.js server is running (Step 3.5), open a new terminal window on the server and run this command:

### Using curl (Linux / macOS / Windows CMD):
```bash
curl -X POST http://localhost:9002/api/admin/create-user \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@yourdomain.com",
    "password": "your-secure-password123",
    "name": "System Admin",
    "role": "admin",
    "adminSecret": "your-admin-creation-secret"
  }'
```

> **IMPORTANT**: Make sure to replace `admin@yourdomain.com` and `your-secure-password123` with your real details, and most importantly, replace `your-admin-creation-secret` with the exact secret you placed inside your `.env` file!

Once it succeeds, you can go to `http://your-server-ip:9002/login` in your browser and log in with those credentials!
