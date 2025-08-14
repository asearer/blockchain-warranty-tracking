# WarrantyChain Deployment Guide

## Overview

This comprehensive deployment guide covers all aspects of deploying the WarrantyChain blockchain warranty tracking system across different environments, from local development to production deployment.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Environment Setup](#environment-setup)
- [Local Development Deployment](#local-development-deployment)
- [Testnet Deployment](#testnet-deployment)
- [Production Deployment](#production-deployment)
- [Docker Deployment](#docker-deployment)
- [Cloud Deployment](#cloud-deployment)
- [Monitoring and Maintenance](#monitoring-and-maintenance)
- [Troubleshooting](#troubleshooting)
- [Security Checklist](#security-checklist)

## Prerequisites

### System Requirements

**Minimum Requirements:**
- **CPU:** 2 cores
- **RAM:** 4GB
- **Storage:** 20GB SSD
- **Network:** Stable internet connection

**Recommended for Production:**
- **CPU:** 4+ cores
- **RAM:** 8GB+
- **Storage:** 50GB+ SSD
- **Network:** High-speed internet with low latency

### Software Dependencies

#### Required Software
- **Node.js:** 18.0.0 or higher
- **npm:** 8.0.0 or higher
- **Python:** 3.8 or higher
- **Git:** Latest version
- **Docker:** 20.10+ (optional but recommended)

#### Optional Tools
- **PM2:** For production process management
- **Nginx:** For reverse proxy and load balancing
- **Certbot:** For SSL certificate management

### Blockchain Access

#### RPC Providers
- **Infura:** [infura.io](https://infura.io)
- **Alchemy:** [alchemy.com](https://alchemy.com)
- **QuickNode:** [quicknode.com](https://quicknode.com)
- **Moralis:** [moralis.io](https://moralis.io)

#### Supported Networks
- **Ethereum Mainnet:** Chain ID 1
- **Polygon:** Chain ID 137
- **Polygon Mumbai:** Chain ID 80001 (testnet)
- **Ethereum Sepolia:** Chain ID 11155111 (testnet)
- **Local Hardhat:** Chain ID 1337 (development)

## Environment Setup

### 1. Clone Repository

```bash
git clone https://github.com/your-org/blockchain-warranty-tracking.git
cd blockchain-warranty-tracking
```

### 2. Install Dependencies

```bash
# Install all project dependencies
npm run install:all

# Or install individually
npm install                    # Root dependencies
npm run install:contracts      # Smart contract dependencies
npm run install:backend        # Backend dependencies
npm run install:frontend       # Frontend dependencies
npm run install:ai            # AI/ML dependencies
```

### 3. Environment Configuration

Create environment files for each component:

#### Smart Contracts (.env)
```bash
cd contracts
cp .env.example .env
```

Edit `contracts/.env`:
```bash
# Network Configuration
POLYGON_RPC_URL=https://polygon-rpc.com/
MUMBAI_RPC_URL=https://rpc-mumbai.maticvigil.com/
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY

# Deployment Account
PRIVATE_KEY=0xYOUR_PRIVATE_KEY_HERE

# API Keys for Verification
POLYGONSCAN_API_KEY=YOUR_POLYGONSCAN_API_KEY
ETHERSCAN_API_KEY=YOUR_ETHERSCAN_API_KEY

# Gas Configuration
GAS_LIMIT=500000
GAS_PRICE=20000000000
```

#### Backend (.env)
```bash
cd ../backend
cp .env.example .env
```

Edit `backend/.env`:
```bash
# Server Configuration
PORT=3000
NODE_ENV=development

# Blockchain Configuration
PROVIDER_URL=https://polygon-rpc.com/
CONTRACT_ADDRESS=0xYOUR_CONTRACT_ADDRESS
PRIVATE_KEY=0xYOUR_PRIVATE_KEY_HERE

# IPFS Configuration
IPFS_API_URL=https://ipfs.infura.io:5001
IPFS_PROJECT_ID=YOUR_IPFS_PROJECT_ID
IPFS_PROJECT_SECRET=YOUR_IPFS_PROJECT_SECRET

# Database (optional)
DATABASE_URL=mongodb://localhost:27017/warranty_tracking

# Security
JWT_SECRET=your-secure-jwt-secret-here
CORS_ORIGIN=http://localhost:3000
```

#### Frontend (.env)
```bash
cd ../frontend
cp .env.example .env
```

Edit `frontend/.env`:
```bash
# API Configuration
REACT_APP_API_URL=http://localhost:3000/api
REACT_APP_CONTRACT_ADDRESS=0xYOUR_CONTRACT_ADDRESS

# Web3 Configuration
REACT_APP_INFURA_PROJECT_ID=YOUR_INFURA_PROJECT_ID
REACT_APP_WALLETCONNECT_PROJECT_ID=YOUR_WALLETCONNECT_PROJECT_ID

# Network Configuration
REACT_APP_DEFAULT_CHAIN_ID=137
REACT_APP_SUPPORTED_CHAINS=1,137,80001,11155111

# Features
REACT_APP_ENABLE_AI_FEATURES=true
REACT_APP_ENABLE_ANALYTICS=true
```

## Local Development Deployment

### Automated Deployment

Use the provided deployment script for quick setup:

```bash
# Deploy everything locally
./scripts/deploy.sh

# Deploy with specific options
./scripts/deploy.sh --network localhost --environment development
```

### Manual Deployment

#### Step 1: Start Local Blockchain

```bash
cd contracts
npm run node
```

This starts a Hardhat node on `http://localhost:8545`

#### Step 2: Deploy Smart Contracts

```bash
# In a new terminal
cd contracts
npm run deploy:localhost
```

#### Step 3: Start Backend Service

```bash
cd backend
npm run dev
```

Backend will be available at `http://localhost:3000`

#### Step 4: Start Frontend Application

```bash
cd frontend
npm start
```

Frontend will be available at `http://localhost:3001`

#### Step 5: Verify Deployment

```bash
# Check API health
curl http://localhost:3000/api/health

# Check contract info
curl http://localhost:3000/api/contract-info
```

## Testnet Deployment

### Mumbai Testnet (Polygon)

#### Step 1: Get Test Tokens

1. Visit [Mumbai Faucet](https://faucet.polygon.technology/)
2. Enter your wallet address
3. Request test MATIC tokens

#### Step 2: Deploy Contracts

```bash
cd contracts
npm run deploy:mumbai
```

#### Step 3: Verify Contracts

```bash
npm run verify:mumbai
```

#### Step 4: Update Configuration

Update environment files with deployed contract address:

```bash
# Update backend/.env
CONTRACT_ADDRESS=0xYOUR_DEPLOYED_CONTRACT_ADDRESS

# Update frontend/.env
REACT_APP_CONTRACT_ADDRESS=0xYOUR_DEPLOYED_CONTRACT_ADDRESS
```

#### Step 5: Deploy Backend and Frontend

```bash
# Backend (staging)
cd backend
NODE_ENV=staging npm start

# Frontend (staging)
cd frontend
REACT_APP_ENV=staging npm run build
```

### Sepolia Testnet (Ethereum)

Similar process to Mumbai, but use Sepolia-specific commands:

```bash
# Deploy to Sepolia
npm run deploy:sepolia

# Verify on Sepolia
npm run verify:sepolia
```

Get Sepolia ETH from [Sepolia Faucet](https://sepoliafaucet.com/)

## Production Deployment

### Pre-deployment Checklist

- [ ] Security audit completed
- [ ] All tests passing
- [ ] Environment variables configured
- [ ] SSL certificates ready
- [ ] Backup procedures in place
- [ ] Monitoring tools configured
- [ ] Domain names configured

### Smart Contract Production Deployment

#### Step 1: Final Testing

```bash
# Run comprehensive tests
npm run test
npm run test:coverage

# Security analysis
npm audit
```

#### Step 2: Deploy to Mainnet

```bash
cd contracts

# Deploy to Polygon mainnet
npm run deploy:polygon

# Or deploy to Ethereum mainnet
npm run deploy:ethereum
```

#### Step 3: Verify Contracts

```bash
# Verify on Polygonscan
npm run verify:polygon

# Or verify on Etherscan
npm run verify:ethereum
```

### Backend Production Deployment

#### Using PM2

```bash
cd backend

# Build application
npm run build

# Install PM2 globally
npm install -g pm2

# Create PM2 ecosystem file
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'warranty-backend',
    script: 'src/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
}
EOF

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### Using Docker

```bash
# Build Docker image
docker build -f ../infra/Dockerfile -t warranty-backend .

# Run container
docker run -d \
  --name warranty-backend \
  -p 3000:3000 \
  --env-file .env \
  --restart unless-stopped \
  warranty-backend
```

### Frontend Production Deployment

#### Build for Production

```bash
cd frontend

# Build optimized bundle
npm run build

# Analyze bundle size (optional)
npm run analyze
```

#### Deploy to Static Hosting

**Netlify:**
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
netlify deploy --prod --dir=build
```

**Vercel:**
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

**AWS S3 + CloudFront:**
```bash
# Install AWS CLI
aws configure

# Sync to S3
aws s3 sync build/ s3://your-warranty-chain-bucket --delete

# Invalidate CloudFront
aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"
```

## Docker Deployment

### Single Container Deployment

#### Backend Only

```dockerfile
# Use official Node.js runtime
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY backend/package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY backend/src ./src

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Start application
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t warranty-backend -f backend/Dockerfile .
docker run -d -p 3000:3000 --env-file backend/.env warranty-backend
```

### Multi-Container Deployment with Docker Compose

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  backend:
    build:
      context: .
      dockerfile: infra/Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    env_file:
      - backend/.env
    volumes:
      - backend_uploads:/app/uploads
    depends_on:
      - mongodb
      - redis
    restart: unless-stopped

  frontend:
    build:
      context: frontend
      dockerfile: Dockerfile.prod
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - backend
    restart: unless-stopped

  mongodb:
    image: mongo:6-alpine
    environment:
      MONGO_INITDB_ROOT_USERNAME: warranty_user
      MONGO_INITDB_ROOT_PASSWORD: secure_password
    volumes:
      - mongodb_data:/data/db
    ports:
      - "27017:27017"
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - backend
      - frontend
    restart: unless-stopped

volumes:
  backend_uploads:
  mongodb_data:
  redis_data:
```

Deploy with Docker Compose:
```bash
docker-compose up -d
```

## Cloud Deployment

### AWS Deployment

#### Using AWS ECS

1. **Create ECR Repository**
```bash
aws ecr create-repository --repository-name warranty-backend
```

2. **Build and Push Image**
```bash
# Get login token
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 123456789012.dkr.ecr.us-east-1.amazonaws.com

# Build image
docker build -t warranty-backend .

# Tag image
docker tag warranty-backend:latest 123456789012.dkr.ecr.us-east-1.amazonaws.com/warranty-backend:latest

# Push image
docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/warranty-backend:latest
```

3. **Create ECS Service**
```bash
# Create task definition, service, etc. using AWS CLI or Console
```

#### Using AWS Lambda (Serverless)

For serverless deployment, modify the backend to work with Lambda:

```bash
# Install serverless framework
npm install -g serverless

# Create serverless.yml configuration
# Deploy
serverless deploy
```

### Google Cloud Platform

#### Using Cloud Run

```bash
# Build and deploy
gcloud run deploy warranty-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Microsoft Azure

#### Using Container Instances

```bash
# Create resource group
az group create --name warranty-chain --location eastus

# Deploy container
az container create \
  --resource-group warranty-chain \
  --name warranty-backend \
  --image your-registry/warranty-backend:latest \
  --dns-name-label warranty-chain \
  --ports 3000
```

## Monitoring and Maintenance

### Application Monitoring

#### PM2 Monitoring

```bash
# View running processes
pm2 list

# View logs
pm2 logs

# Monitor resources
pm2 monit

# Restart application
pm2 restart warranty-backend
```

#### Health Checks

Create health check endpoints:

```javascript
// Health check with detailed status
app.get('/api/health', async (req, res) => {
  try {
    // Check database connection
    const dbStatus = await checkDatabaseConnection();

    // Check blockchain connection
    const blockchainStatus = await checkBlockchainConnection();

    // Check contract status
    const contractStatus = await checkContractStatus();

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      checks: {
        database: dbStatus,
        blockchain: blockchainStatus,
        contract: contractStatus
      }
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});
```

### Log Management

#### Structured Logging

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console()
  ]
});
```

#### Log Rotation

```bash
# Install logrotate configuration
sudo tee /etc/logrotate.d/warranty-chain << EOF
/var/log/warranty-chain/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    copytruncate
}
EOF
```

### Database Backup

#### MongoDB Backup

```bash
# Create backup script
cat > backup-mongodb.sh << EOF
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/mongodb"
mkdir -p $BACKUP_DIR

mongodump --uri="mongodb://username:password@localhost:27017/warranty_db" \
  --out="$BACKUP_DIR/backup_$DATE"

# Compress backup
tar -czf "$BACKUP_DIR/backup_$DATE.tar.gz" -C "$BACKUP_DIR" "backup_$DATE"
rm -rf "$BACKUP_DIR/backup_$DATE"

# Keep only last 7 days
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
EOF

chmod +x backup-mongodb.sh

# Add to crontab for daily backups
echo "0 2 * * * /path/to/backup-mongodb.sh" | crontab -
```

### SSL/TLS Configuration

#### Using Let's Encrypt

```bash
# Install certbot
sudo apt-get update
sudo apt-get install certbot python3-certbot-nginx

# Generate certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

#### Nginx Configuration

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Frontend
    location / {
        try_files $uri $uri/ /index.html;
        root /var/www/warranty-chain/build;
    }

    # API
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Troubleshooting

### Common Issues

#### Contract Deployment Failures

**Issue:** Gas estimation failed
```bash
Error: cannot estimate gas; transaction may fail
```

**Solutions:**
1. Increase gas limit in hardhat.config.js
2. Check network congestion
3. Verify contract code for infinite loops
4. Ensure sufficient balance for gas fees

#### Backend Connection Issues

**Issue:** Cannot connect to blockchain
```bash
Error: could not detect network
```

**Solutions:**
1. Check RPC URL configuration
2. Verify network connectivity
3. Try alternative RPC providers
4. Check API key limits

#### Frontend Build Failures

**Issue:** Out of memory during build
```bash
FATAL ERROR: Ineffective mark-compacts near heap limit
```

**Solutions:**
1. Increase Node.js memory limit:
```bash
export NODE_OPTIONS="--max_old_space_size=4096"
npm run build
```

2. Use CI=false to ignore warnings:
```bash
CI=false npm run build
```

### Performance Optimization

#### Backend Optimization

1. **Enable compression**
```javascript
const compression = require('compression');
app.use(compression());
```

2. **Implement caching**
```javascript
const redis = require('redis');
const client = redis.createClient();

// Cache warranty data
app.get('/api/warranty/:id', async (req, res) => {
  const cached = await client.get(`warranty:${req.params.id}`);
  if (cached) {
    return res.json(JSON.parse(cached));
  }

  const warranty = await getWarrantyFromBlockchain(req.params.id);
  await client.setex(`warranty:${req.params.id}`, 300, JSON.stringify(warranty));
  res.json(warranty);
});
```

3. **Connection pooling**
```javascript
const provider = new ethers.JsonRpcProvider(PROVIDER_URL, {
  maxConnections: 10,
  timeout: 30000
});
```

#### Frontend Optimization

1. **Code splitting**
```javascript
const RegisterWarranty = lazy(() => import('./pages/RegisterWarranty'));
const ViewWarranty = lazy(() => import('./pages/ViewWarranty'));
```

2. **Image optimization**
```javascript
// Use next/image or similar optimized image components
import Image from 'next/image';
```

3. **Bundle analysis**
```bash
npm run analyze
```

### Debugging

#### Enable Debug Logging

```bash
# Backend debugging
DEBUG=warranty:* npm run dev

# Frontend debugging
REACT_APP_DEBUG=true npm start
```

#### Blockchain Debugging

```javascript
// Enable ethers debugging
ethers.utils.Logger.setLogLevel(ethers.utils.Logger.levels.DEBUG);

// Log transaction details
const tx = await contract.registerWarranty(...args);
console.log('Transaction hash:', tx.hash);
console.log('Transaction details:', tx);

const receipt = await tx.wait();
console.log('Transaction receipt:', receipt);
console.log('Gas used:', receipt.gasUsed.toString());
```

## Security Checklist

### Pre-Production Security

- [ ] **Smart Contract Security**
  - [ ] Professional security audit completed
  - [ ] No hardcoded values or test keys
  - [ ] Access controls properly implemented
  - [ ] Reentrancy protection in place
  - [ ] Input validation on all functions

- [ ] **Backend Security**
  - [ ] Environment variables properly set
  - [ ] No sensitive data in logs
  - [ ] Rate limiting implemented
  - [ ] Input validation and sanitization
  - [ ] CORS properly configured
  - [ ] HTTPS enforced

- [ ] **Frontend Security**
  - [ ] No API keys in client code
  - [ ] XSS protection implemented
  - [ ] Content Security Policy configured
  - [ ] Secure Web3 wallet integration
  - [ ] Input validation on forms

- [ ] **Infrastructure Security**
  - [ ] SSL certificates properly configured
  - [ ] Database access restricted
  - [ ] Firewall rules in place
  - [ ] Regular security updates scheduled
  - [ ] Backup encryption enabled

### Production Security Monitoring

- [ ] Log monitoring for suspicious activity
- [ ] Automated security scanning
- [ ] Regular dependency updates
- [ ] Incident response plan in place
- [ ] Security contact information published

## Maintenance Schedule

### Daily Tasks
- Check application logs
- Monitor system resources
- Verify backup completion
- Check SSL certificate status

### Weekly Tasks
- Review security logs
- Update dependencies (dev/test first)
- Performance monitoring review
- Database maintenance

### Monthly Tasks
- Security audit
- Backup restoration test
- Disaster recovery test
- Update documentation

### Quarterly Tasks
- Comprehensive security review
- Infrastructure capacity planning
- Contract upgrade planning (if needed)
- Team security training
