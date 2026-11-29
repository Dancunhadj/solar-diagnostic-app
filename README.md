# Diagnóstico de Eficiência Operacional — Integradores de Energia Solar
### Plataforma de Mapeamento de Oportunidades & Agentes de IA

Plataforma completa para **empresas integradoras de energia solar**, permitindo identificar gargalos operacionais e demonstrar o valor de **Agentes Autônomos de Inteligência Artificial** para cada departamento do negócio.

---

## 🚀 Como Subir no Servidor com Docker (Porta 3056)

### Opção 1: Via Docker Compose (Recomendado)

Basta rodar na pasta do projeto:

```bash
docker compose up -d --build
```

Ou usando o script de deploy automatizado:
```bash
chmod +x deploy.sh
./deploy.sh
```

### Opção 2: Via Docker CLI Tradicional

```bash
# 1. Construir a imagem Docker
docker build -t solar-diagnostic-app .

# 2. Rodar o container mapeando a porta 3056 e os volumes persistentes
docker run -d \
  --name solar-diagnostic-app \
  --restart unless-stopped \
  -p 3056:3056 \
  -v $(pwd)/diagnosticos.db:/app/diagnosticos.db \
  -v $(pwd)/emails_sent.log:/app/emails_sent.log \
  solar-diagnostic-app
```

### Opção 3: Execução Direta com Node.js (Sem Docker)

Requisito: Node.js >= 22 (suporte nativo a `node:sqlite`).

```bash
npm start
# ou
node server.js
```

---

## 🌐 Links de Acesso (Porta 3056)

- **Página Pública do Diagnóstico (Landing + Questionário):**  
  `http://SEU_IP_OU_DOMINIO:3056/`
- **Painel Administrativo com Dossiês & KPIs:**  
  `http://SEU_IP_OU_DOMINIO:3056/admin`
- **Exportação de Leads em Planilha (CSV):**  
  `http://SEU_IP_OU_DOMINIO:3056/api/admin/export`

---

## 📦 Arquivos Empacotados para Envio ao Servidor

Criamos dois pacotes prontos para você transferir diretamente via `scp`, `rsync`, FTP ou gerenciador de arquivos:
- `solar-diagnostic-app.tar.gz`
- `solar-diagnostic-app.zip`

### Como descompactar no seu servidor Linux:
```bash
# Se transferiu o arquivo .tar.gz:
tar -xzf solar-diagnostic-app.tar.gz -C /caminho/onde/vai/rodar/
cd /caminho/onde/vai/rodar/
docker compose up -d --build

# Ou se transferiu o .zip:
unzip solar-diagnostic-app.zip -d /caminho/onde/vai/rodar/
cd /caminho/onde/vai/rodar/
docker compose up -d --build
```

---

## ⚙️ Variáveis de Ambiente

Arquivo `.env` (opcional):
```ini
PORT=3056
NOTIFICATION_EMAIL=dancunha@me.com
NODE_ENV=production
```
