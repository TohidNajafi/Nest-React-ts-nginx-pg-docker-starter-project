# Deployment Guide

This guide covers deployment for both development and production environments.

## Prerequisites

- Docker & Docker Compose
- Node.js 20+ (for local development)
- PostgreSQL (for local development without Docker)

## Environment Variables

### Backend Environment Variables

Create these files (examples provided):
- `.env.dev` - Development environment
- `.env.prod` - Production environment  
- `backend/.env` - Local development

Required variables:
```env
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mino
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false

# JWT Secrets (IMPORTANT: Change in production!)
JWT_ACCESS_SECRET=your-strong-access-secret
JWT_ACCESS_TTL=15m
JWT_REFRESH_SECRET=your-strong-refresh-secret
JWT_REFRESH_TTL=30d

# CORS
CORS_ORIGIN=*

# PostgreSQL (for docker-compose)
POSTGRES_DB=app
POSTGRES_USER=app
POSTGRES_PASSWORD=app_password
```

### Webapp Environment Variables

Create `webapp/.env`:
```env
VITE_API_BASE_URL=http://localhost:3000
```

For production, update to your production API URL.

---

## Local Development (Without Docker)

### Backend

```bash
cd backend

# Install dependencies
pnpm install

# Run migrations
pnpm migration:run

# Start dev server
pnpm run start:dev
```

Backend runs on: `http://localhost:3000`  
API docs: `http://localhost:3000/docs`

### Webapp

```bash
cd webapp

# Install dependencies
npm install

# Start dev server
npm run dev
```

Webapp runs on: `http://localhost:5173`

---

## Docker Development Mode

Runs with hot-reload for both backend and webapp.

```bash
# Start all services
docker-compose -f compose.yml -f compose.dev.yml up --build

# Or in detached mode
docker-compose -f compose.yml -f compose.dev.yml up -d --build
```

### Services:
- **nginx**: http://localhost:8080 (reverse proxy)
- **backend**: http://localhost:3000 (direct access)
- **webapp**: http://localhost:5173 (direct access)
- **postgres**: localhost:5432

### Run migrations in Docker:

```bash
docker exec -it backend pnpm migration:run
```

### View logs:

```bash
# All services
docker-compose -f compose.yml -f compose.dev.yml logs -f

# Specific service
docker-compose -f compose.yml -f compose.dev.yml logs -f backend
```

---

## Docker Production Mode

Optimized builds with nginx serving static files.

### 1. Update environment variables

Edit `.env.prod`:
- Set strong JWT secrets
- Configure production database credentials
- Set proper CORS_ORIGIN
- Enable DB_SSL if needed

### 2. Build and start

```bash
# Build and start
docker-compose -f compose.yml -f compose.prod.yml up -d --build

# View logs
docker-compose -f compose.yml -f compose.prod.yml logs -f
```

### 3. Run migrations

```bash
docker exec -it backend pnpm migration:run
```

### Services:
- **nginx**: http://localhost:80 (all traffic goes through here)
- Frontend: `http://localhost/`
- API: `http://localhost/v1/`
- Docs: `http://localhost/docs`
- Health: `http://localhost/health`

---

## Production Deployment Checklist

### Security

- [ ] Change all default passwords
- [ ] Generate strong JWT secrets (use: `openssl rand -base64 64`)
- [ ] Set proper CORS_ORIGIN (not `*`)
- [ ] Enable database SSL (DB_SSL=true)
- [ ] Use environment secrets (not committed to git)
- [ ] Set up HTTPS with SSL certificates
- [ ] Configure firewall rules
- [ ] Enable rate limiting (already configured in backend)

### Database

- [ ] Run migrations: `docker exec -it backend pnpm migration:run`
- [ ] Create initial admin user
- [ ] Set up database backups
- [ ] Configure connection pooling if needed

### Monitoring

- [ ] Set up logging aggregation
- [ ] Configure health checks
- [ ] Set up alerts for errors
- [ ] Monitor resource usage

### Performance

- [ ] Enable gzip compression in nginx
- [ ] Configure caching headers
- [ ] Set up CDN for static assets (optional)
- [ ] Database query optimization

---

## Useful Commands

### Docker

```bash
# Stop all services
docker-compose -f compose.yml -f compose.dev.yml down

# Stop and remove volumes (deletes database!)
docker-compose -f compose.yml -f compose.dev.yml down -v

# Rebuild specific service
docker-compose -f compose.yml -f compose.dev.yml up -d --build backend

# Execute command in container
docker exec -it backend pnpm run migration:generate

# View container logs
docker logs -f backend

# Access container shell
docker exec -it backend sh
```

### Database

```bash
# Access PostgreSQL in Docker
docker exec -it postgres psql -U app -d app

# Backup database
docker exec postgres pg_dump -U app app > backup.sql

# Restore database
docker exec -i postgres psql -U app app < backup.sql
```

### Migrations

```bash
# Generate new migration
pnpm migration:generate

# Run migrations
pnpm migration:run

# Revert last migration
pnpm migration:revert
```

---

## Architecture

### Development Mode
```
[Your Browser]
     ↓
[nginx:8080] ────→ [backend:3000] ──→ [postgres:5432]
     ↓
[webapp:5173]
```

### Production Mode
```
[Your Browser]
     ↓
[nginx:80] ────→ [backend:3000] ──→ [postgres:5432]
     ↓
[webapp (static files served by nginx)]
```

### API Routes

- Frontend: `/` → webapp
- API: `/v1/*` → backend
- Docs: `/docs` → backend swagger
- Health: `/health` → backend health check

---

## Troubleshooting

### Backend won't start

1. Check environment variables are set
2. Verify database is running and accessible
3. Check logs: `docker logs backend`
4. Ensure migrations have run

### Webapp shows connection errors

1. Check `VITE_API_BASE_URL` in webapp/.env
2. Verify backend is running
3. Check CORS settings in backend

### Database connection errors

1. Verify postgres container is healthy: `docker ps`
2. Check DB credentials match in both services
3. Ensure database exists: `docker exec -it postgres psql -U app -l`

### Port already in use

```bash
# Find process using port
lsof -i :3000

# Kill process
kill -9 <PID>
```

---

## Support

For issues, check:
1. Container logs
2. Environment variables
3. Network connectivity between containers
4. Database status and migrations

