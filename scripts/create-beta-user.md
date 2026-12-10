# Create Beta Test User

## Instructions to Create Your First Beta Test User

Once your app is running (locally or on Vercel), use this curl command or any API client (like Postman) to create a beta test user:

### Using curl (Command Line):

```bash
curl -X POST http://localhost:3000/api/admin/create-user \
  -H "Content-Type: application/json" \
  -d '{
    "email": "betatester@example.com",
    "password": "password123",
    "name": "Beta Tester",
    "role": "beta_tester",
    "adminSecret": "admin-secret-for-creating-users-change-this-in-production"
  }'
```

### Using PowerShell (Windows):

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/admin/create-user" -Method POST -ContentType "application/json" -Body '{
  "email": "betatester@example.com",
  "password": "password123",
  "name": "Beta Tester",
  "role": "beta_tester",
  "adminSecret": "admin-secret-for-creating-users-change-this-in-production"
}'
```

### For Production (Vercel):

Replace `http://localhost:3000` with your Vercel URL:

```bash
curl -X POST https://your-app.vercel.app/api/admin/create-user \
  -H "Content-Type: application/json" \
  -d '{
    "email": "betatester@example.com",
    "password": "password123",
    "name": "Beta Tester",
    "role": "beta_tester",
    "adminSecret": "admin-secret-for-creating-users-change-this-in-production"
  }'
```

## Important Notes:

1. **Change the ADMIN_SECRET** in your `.env` file before using this in production
2. **Change the NEXTAUTH_SECRET** to a random 32+ character string
3. You can create multiple beta testers by changing the email and name
4. The default role is `beta_tester`, but you can also use `admin` or `user`

## After Creating User:

You can then login at:
- Local: http://localhost:3000/login
- Production: https://your-app.vercel.app/login

With the credentials:
- Email: betatester@example.com
- Password: password123

