#!/bin/bash
set -e

echo "=========================================================="
echo "🚀 Iniciando deploy do SolarAI Efficiency no Docker..."
echo "Porta: 3056"
echo "=========================================================="

# Criar pasta de persistência se não existir
mkdir -p data

# Subir com docker compose
if command -v docker-compose &> /dev/null; then
  docker-compose down || true
  docker-compose build
  docker-compose up -d
elif docker compose version &> /dev/null; then
  docker compose down || true
  docker compose build
  docker compose up -d
else
  echo "Docker Compose não encontrado. Rodando via Docker CLI..."
  docker build -t solar-diagnostic-app .
  docker stop solar-diagnostic-app 2>/dev/null || true
  docker rm solar-diagnostic-app 2>/dev/null || true
  docker run -d \
    --name solar-diagnostic-app \
    --restart unless-stopped \
    -p 3056:3056 \
    -v "$(pwd)/data:/app/data" \
    solar-diagnostic-app
fi

echo "=========================================================="
echo "✅ Deploy concluído com sucesso!"
echo "🌐 Site do Diagnóstico: http://localhost:3056"
echo "📊 Dashboard Admin:      http://localhost:3056/admin"
echo "=========================================================="
