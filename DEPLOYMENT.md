# Deployment Guide

This guide covers deploying DanceAvatar to production environments.

## Frontend Deployment (Vercel)

### Prerequisites
- Vercel account
- GitHub repository connected to Vercel

### Steps

1. **Prepare Environment Variables**
   Create `.env.production` in `client/`:
   ```env
   VITE_API_URL=https://api.yourdomain.com/api/v1
   ```

2. **Deploy to Vercel**
   ```bash
   cd client
   npm install -g vercel
   vercel deploy --prod
   ```

3. **Configure Build Settings**
   - Framework Preset: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

4. **Set Environment Variables in Vercel Dashboard**
   - Go to Project Settings → Environment Variables
   - Add `VITE_API_URL`

## Backend Deployment (AWS ECS/Fargate)

### Prerequisites
- AWS Account
- AWS CLI configured
- Docker installed
- ECR repository created

### Steps

1. **Build and Push Docker Image**
   ```bash
   # Login to ECR
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com

   # Build image
   cd server
   docker build -t danceavatar-server .

   # Tag image
   docker tag danceavatar-server:latest YOUR_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/danceavatar-server:latest

   # Push image
   docker push YOUR_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/danceavatar-server:latest
   ```

2. **Create ECS Task Definition**
   Create `task-definition.json`:
   ```json
   {
     "family": "danceavatar-server",
     "networkMode": "awsvpc",
     "requiresCompatibilities": ["FARGATE"],
     "cpu": "512",
     "memory": "1024",
     "containerDefinitions": [
       {
         "name": "danceavatar-server",
         "image": "YOUR_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/danceavatar-server:latest",
         "portMappings": [
           {
             "containerPort": 3001,
             "protocol": "tcp"
           }
         ],
         "environment": [
           {
             "name": "NODE_ENV",
             "value": "production"
           }
         ],
         "secrets": [
           {
             "name": "DATABASE_URL",
             "valueFrom": "arn:aws:secretsmanager:region:account:secret:db-url"
           },
           {
             "name": "JWT_SECRET",
             "valueFrom": "arn:aws:secretsmanager:region:account:secret:jwt-secret"
           }
         ],
         "logConfiguration": {
           "logDriver": "awslogs",
           "options": {
             "awslogs-group": "/ecs/danceavatar-server",
             "awslogs-region": "us-east-1",
             "awslogs-stream-prefix": "ecs"
           }
         }
       }
     ]
   }
   ```

3. **Register Task Definition**
   ```bash
   aws ecs register-task-definition --cli-input-json file://task-definition.json
   ```

4. **Create ECS Service**
   ```bash
   aws ecs create-service \
     --cluster danceavatar-cluster \
     --service-name danceavatar-server \
     --task-definition danceavatar-server \
     --desired-count 2 \
     --launch-type FARGATE \
     --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}"
   ```

## Backend Deployment (Render)

### Steps

1. **Connect Repository**
   - Go to Render Dashboard
   - Click "New" → "Web Service"
   - Connect your GitHub repository

2. **Configure Service**
   - Name: `danceavatar-server`
   - Environment: `Docker`
   - Region: Choose closest region
   - Branch: `main`
   - Root Directory: `server`
   - Dockerfile Path: `server/Dockerfile`

3. **Set Environment Variables**
   - `DATABASE_URL`
   - `REDIS_URL`
   - `JWT_SECRET`
   - `S3_BUCKET`
   - `S3_REGION`
   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`
   - `AVATAR_API_KEY`
   - `MOTION_API_KEY`
   - `OPENAI_API_KEY`
   - `WHISPER_API_KEY`
   - `NODE_ENV=production`
   - `PORT=3001`
   - `CORS_ORIGIN=https://your-frontend-domain.com`

4. **Deploy**
   - Click "Create Web Service"
   - Render will build and deploy automatically

## Database Setup (PostgreSQL)

### Option 1: AWS RDS

1. **Create RDS Instance**
   ```bash
   aws rds create-db-instance \
     --db-instance-identifier danceavatar-db \
     --db-instance-class db.t3.micro \
     --engine postgres \
     --master-username danceavatar \
     --master-user-password YOUR_PASSWORD \
     --allocated-storage 20
   ```

2. **Run Migrations**
   ```bash
   cd server
   DATABASE_URL="postgresql://user:pass@host:5432/db" npx prisma migrate deploy
   ```

### Option 2: Render PostgreSQL

1. Create PostgreSQL database in Render
2. Copy connection string
3. Run migrations:
   ```bash
   DATABASE_URL="your-render-db-url" npx prisma migrate deploy
   ```

## Redis Setup

### Option 1: AWS ElastiCache

1. Create ElastiCache Redis cluster
2. Update `REDIS_URL` in environment variables

### Option 2: Redis Cloud

1. Sign up at Redis Cloud
2. Create database
3. Copy connection URL
4. Update `REDIS_URL` in environment variables

## S3 Setup

1. **Create S3 Bucket**
   ```bash
   aws s3 mb s3://danceavatar-assets --region us-east-1
   ```

2. **Configure CORS**
   ```json
   [
     {
       "AllowedHeaders": ["*"],
       "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
       "AllowedOrigins": ["https://your-frontend-domain.com"],
       "ExposeHeaders": []
     }
   ]
   ```

3. **Set Bucket Policy** (for private access)
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Principal": {
           "AWS": "arn:aws:iam::ACCOUNT:user/YOUR_USER"
         },
         "Action": ["s3:GetObject", "s3:PutObject"],
         "Resource": "arn:aws:s3:::danceavatar-assets/*"
       }
     ]
   }
   ```

## CI/CD with GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v1
      
      - name: Build and push image
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
          ECR_REPOSITORY: danceavatar-server
          IMAGE_TAG: ${{ github.sha }}
        run: |
          docker build -t $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG ./server
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG
      
      - name: Update ECS service
        run: |
          aws ecs update-service \
            --cluster danceavatar-cluster \
            --service danceavatar-server \
            --force-new-deployment

  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          cd client
          npm ci
      
      - name: Build
        run: |
          cd client
          npm run build
        env:
          VITE_API_URL: ${{ secrets.VITE_API_URL }}
      
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: ./client
```

## Health Checks

### Backend Health Check
```bash
curl https://api.yourdomain.com/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Monitoring

### Recommended Tools
- **Application Monitoring**: Sentry, Datadog
- **Logging**: CloudWatch (AWS), Logtail (Render)
- **Uptime Monitoring**: UptimeRobot, Pingdom
- **Error Tracking**: Sentry

### Set Up Sentry
```bash
npm install @sentry/node
```

Add to `server/src/index.ts`:
```typescript
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

## Security Checklist

- [ ] Use HTTPS for all endpoints
- [ ] Set secure CORS origins
- [ ] Use environment variables for secrets
- [ ] Enable rate limiting
- [ ] Use AWS Secrets Manager or similar
- [ ] Enable S3 bucket encryption
- [ ] Set up WAF (Web Application Firewall)
- [ ] Regular security updates
- [ ] Enable database backups
- [ ] Set up monitoring and alerts

## Scaling Considerations

- **Horizontal Scaling**: Use load balancer with multiple ECS tasks
- **Database**: Consider read replicas for high traffic
- **Caching**: Use Redis for session storage and caching
- **CDN**: Use CloudFront for static assets
- **Queue Workers**: Run separate workers for job processing

## Cost Optimization

- Use spot instances for non-critical workloads
- Enable auto-scaling based on CPU/memory
- Use S3 lifecycle policies for old files
- Monitor and optimize database queries
- Use CloudWatch for cost tracking

