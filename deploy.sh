#!/bin/bash
set -e

echo "=========================================================="
echo "🚀 Iniciando deploy do SolarAI Efficiency no Docker..."
echo "Porta: 3056"
echo "=========================================================="

# Criar arquivos de persistência se não existirem
touch diagnosticos.db
touch emails_sent.log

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
    -v "$(pwd)/diagnosticos.db:/app/diagnosticos.db" \
    -v "$(pwd)/emails_sent.log:/app/emails_sent.log" \
    solar-diagnostic-app
fi

echo "=========================================================="
echo "✅ Deploy concluído com sucesso!"
echo "🌐 Site do Diagnóstico: http://localhost:3056"
echo "📊 Dashboard Admin:      http://localhost:3056/admin"
echo "=========================================================="
