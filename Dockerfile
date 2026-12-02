# Usar imagem oficial Node.js 22 Alpine (leve e com suporte nativo a SQLite)
FROM node:22-alpine

# Definir diretório de trabalho
WORKDIR /app

# Definir variáveis de ambiente padrão
ENV NODE_ENV=production \
    PORT=3056 \
    DB_PATH=/app/data/diagnosticos.db \
    LOG_PATH=/app/data/emails_sent.log \
    NOTIFICATION_EMAIL=dancunha@me.com

# Instalar utilitários básicos (curl para healthcheck)
RUN apk add --no-cache curl

# Copiar arquivos da aplicação
COPY package.json ./
COPY server.js ./
COPY index.html styles.css app.js ./
COPY admin.html admin.css admin.js ./
COPY relatorio.html relatorio.css relatorio.js html2pdf.bundle.min.js ./

# Criar pasta para banco de dados e logs (se necessário)
RUN mkdir -p /app/data

# Expor a porta 3056
EXPOSE 3056

# Healthcheck para monitoramento do container
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3056/ || exit 1

# Comando para iniciar o servidor
CMD ["node", "server.js"]
