#!/bin/bash

# Deployment Verification Script
# This script checks if the deployment is properly configured

set -e

echo "🔍 Verifying  Deployment Configuration..."
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

ERRORS=0
WARNINGS=0

# Check function
check() {
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓${NC} $1"
  else
    echo -e "${RED}✗${NC} $1"
    ((ERRORS++))
  fi
}

warn() {
  echo -e "${YELLOW}⚠${NC} $1"
  ((WARNINGS++))
}

echo "📁 Checking File Structure..."
echo "------------------------------"

# Check Dockerfiles
test -f backend/Dockerfile && check "Backend Dockerfile exists" || check "Backend Dockerfile missing"
test -f webapp/Dockerfile && check "Webapp Dockerfile exists" || check "Webapp Dockerfile missing"

# Check Docker Compose files
test -f compose.yml && check "compose.yml exists" || check "compose.yml missing"
test -f compose.dev.yml && check "compose.dev.yml exists" || check "compose.dev.yml missing"
test -f compose.prod.yml && check "compose.prod.yml exists" || check "compose.prod.yml missing"

# Check .dockerignore
test -f backend/.dockerignore && check "Backend .dockerignore exists" || check "Backend .dockerignore missing"
test -f webapp/.dockerignore && check "Webapp .dockerignore exists" || check "Webapp .dockerignore missing"

# Check nginx config
test -f nginx/default.conf && check "Nginx config exists" || check "Nginx config missing"

echo ""
echo "📝 Checking Configuration Files..."
echo "------------------------------"

# Check backend config
test -f backend/src/config/env.ts && check "Backend env.ts exists" || check "Backend env.ts missing"
test -f backend/src/config/configuration.ts && check "Backend configuration.ts exists" || check "Backend configuration.ts missing"

# Check if JWT config exists in env.ts
if grep -q "jwt:" backend/src/config/env.ts; then
  check "JWT configuration found in env.ts"
else
  check "JWT configuration missing in env.ts"
fi

# Check webapp config
test -f webapp/src/app/config/env.ts && check "Webapp env.ts exists" || check "Webapp env.ts missing"

echo ""
echo "🔐 Checking Environment Files..."
echo "------------------------------"

# Check for environment example files
test -f backend/.env.example && check "Backend .env.example exists" || warn "Backend .env.example missing (optional)"
test -f webapp/.env.example && check "Webapp .env.example exists" || warn "Webapp .env.example missing (optional)"

# Check for actual env files (warn if missing)
if [ -f backend/.env ]; then
  check "Backend .env exists"
else
  warn "Backend .env not found (needed for local development)"
fi

if [ -f webapp/.env ]; then
  check "Webapp .env exists"
else
  warn "Webapp .env not found (needed for local development)"
fi

if [ -f .env.dev ]; then
  check ".env.dev exists"
else
  warn ".env.dev not found (needed for Docker dev mode)"
fi

if [ -f .env.prod ]; then
  check ".env.prod exists"
else
  warn ".env.prod not found (needed for Docker prod mode)"
fi

echo ""
echo "📦 Checking Dependencies..."
echo "------------------------------"

# Check if pnpm is available
if command -v pnpm &> /dev/null; then
  check "pnpm is installed"
else
  warn "pnpm not found (needed for backend development)"
fi

# Check if npm is available
if command -v npm &> /dev/null; then
  check "npm is installed"
else
  check "npm not found"
fi

# Check if docker is available
if command -v docker &> /dev/null; then
  check "Docker is installed"
else
  warn "Docker not found (needed for containerized deployment)"
fi

# Check if docker-compose is available
if command -v docker-compose &> /dev/null; then
  check "docker-compose is installed"
else
  warn "docker-compose not found (needed for orchestration)"
fi

echo ""
echo "🏗️  Checking Backend Setup..."
echo "------------------------------"

# Check if backend dependencies are installed
if [ -d "backend/node_modules" ]; then
  check "Backend dependencies installed"
else
  warn "Backend node_modules not found (run: cd backend && pnpm install)"
fi

# Check for migrations
if [ -d "backend/src/database/migrations" ] && [ "$(ls -A backend/src/database/migrations)" ]; then
  check "Database migrations exist"
else
  warn "No database migrations found"
fi

# Check if health controller exists
test -f backend/src/common/controllers/health.controller.ts && check "Health controller exists" || check "Health controller missing"

echo ""
echo "🌐 Checking Webapp Setup..."
echo "------------------------------"

# Check if webapp dependencies are installed
if [ -d "webapp/node_modules" ]; then
  check "Webapp dependencies installed"
else
  warn "Webapp node_modules not found (run: cd webapp && npm install)"
fi

# Check critical webapp files
test -f webapp/src/services/auth/auth.service.ts && check "Auth service exists" || check "Auth service missing"
test -f webapp/src/services/http/client.ts && check "HTTP client exists" || check "HTTP client missing"

echo ""
echo "📚 Checking Documentation..."
echo "------------------------------"

test -f README.md && check "README.md exists" || check "README.md missing"
test -f DEPLOYMENT.md && check "DEPLOYMENT.md exists" || check "DEPLOYMENT.md missing"

echo ""
echo "================================"
echo "Verification Complete!"
echo "================================"
echo ""

if [ $ERRORS -eq 0 ]; then
  echo -e "${GREEN}✓ No errors found!${NC}"
else
  echo -e "${RED}✗ Found $ERRORS error(s)${NC}"
fi

if [ $WARNINGS -gt 0 ]; then
  echo -e "${YELLOW}⚠ Found $WARNINGS warning(s)${NC}"
fi

echo ""

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
  echo -e "${GREEN}🎉 Everything looks good! Ready to deploy.${NC}"
  echo ""
  echo "Next steps:"
  echo "  Development: docker-compose -f compose.yml -f compose.dev.yml up --build"
  echo "  Production:  docker-compose -f compose.yml -f compose.prod.yml up -d --build"
  exit 0
elif [ $ERRORS -eq 0 ]; then
  echo -e "${YELLOW}⚠ Configuration mostly complete, but some optional files are missing.${NC}"
  echo "Review warnings above and create missing files if needed."
  exit 0
else
  echo -e "${RED}✗ Please fix the errors above before deploying.${NC}"
  exit 1
fi

