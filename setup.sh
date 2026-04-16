#!/bin/bash
# TaskFlow — First-time setup script
# Run this script once to install everything and start the app.
# Usage: bash setup.sh

set -e

echo "==================================="
echo "  TaskFlow Setup Script"
echo "==================================="

# 1. Install system packages
echo ""
echo "[1/5] Installing PostgreSQL and Python tools..."
sudo apt-get update -q
sudo apt-get install -y python3-pip python3-venv postgresql postgresql-contrib

# 2. Start PostgreSQL
echo ""
echo "[2/5] Starting PostgreSQL..."
sudo systemctl enable postgresql
sudo systemctl start postgresql

# 3. Create database and user
echo ""
echo "[3/5] Setting up database..."
sudo -u postgres psql -tc "SELECT 1 FROM pg_user WHERE usename='postgres';" | grep -q 1 || \
  sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'postgres';"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='taskflow';" | grep -q 1 || \
  sudo -u postgres createdb taskflow

echo "Database 'taskflow' is ready."

# 4. Create Python virtual environment and install deps
echo ""
echo "[4/5] Installing Python dependencies..."
cd backend
python3 -m venv venv
source venv/bin/activate
pip install --quiet -r requirements.txt
cd ..

# 5. Run the app
echo ""
echo "[5/5] Starting TaskFlow..."
echo ""
echo "  ✅ App is running at: http://localhost:5000"
echo "  Press Ctrl+C to stop."
echo ""
cd backend
source venv/bin/activate
python run.py
