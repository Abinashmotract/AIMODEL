# DanceAvatar

A full-stack web application that generates controllable 3D avatars from 4-5 photos and enables voice/text commands to control avatar animations (dance, pose, walk).

## Features

- 📸 **Photo Upload**: Upload 4-5 full-body photos to generate a 3D avatar
- 🎭 **3D Avatar Generation**: Creates GLB format 3D avatars using Ready Player Me API
- 🎤 **Voice Commands**: Use microphone or text to control avatar actions
- 🎬 **Motion Generation**: Real-time animation generation via DeepMotion API
- 🎮 **Interactive Viewer**: 3D viewer with animation playback controls
- 📊 **Admin Dashboard**: View avatars, logs, and manage generation jobs

## Tech Stack

### Frontend
- React (Vite) + TypeScript
- react-three-fiber (Three.js wrapper)
- Zustand for state management
- Tailwind CSS for styling
- MUI components

### Backend
- Node.js + Express (TypeScript)
- PostgreSQL + Prisma ORM
- Redis + BullMQ for job queues
- AWS S3 for file storage
- JWT authentication

### Third-Party APIs
- **Avatar Generation**: Ready Player Me
- **Motion Generation**: DeepMotion Animate3D
- **Speech-to-Text**: OpenAI Whisper API
- **LLM**: OpenAI GPT-4/5 for command parsing

## Prerequisites

- Node.js 18+ and npm/yarn
- Docker and Docker Compose (for local development)
- PostgreSQL 14+ (or use Docker)
- Redis 6+ (or use Docker)
- AWS Account with S3 bucket configured

## Quick Start

### 1. Clone and Install

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Environment Setup

Create `.env` files in both `server/` and `client/` directories:

**server/.env:**
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/danceavatar?schema=public"

# Redis
REDIS_URL="redis://localhost:6379"

# AWS S3
S3_BUCKET="your-bucket-name"
S3_REGION="us-east-1"
AWS_ACCESS_KEY_ID="your-access-key"
AWS_SECRET_ACCESS_KEY="your-secret-key"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN="7d"

# API Keys
AVATAR_API_KEY="your-ready-player-me-api-key"
MOTION_API_KEY="your-deepmotion-api-key"
OPENAI_API_KEY="your-openai-api-key"
WHISPER_API_KEY="your-openai-api-key" # Can be same as OPENAI_API_KEY

# Server
PORT=3001
NODE_ENV=development
CORS_ORIGIN="http://localhost:5173"
```

**client/.env:**
```env
VITE_API_URL=http://localhost:3001/api/v1
```

### 3. Database Setup

```bash
cd server
npx prisma migrate dev
npx prisma generate
```

### 4. Run with Docker Compose (Recommended)

```bash
# From project root
docker-compose up -d

# This starts:
# - PostgreSQL on port 5432
# - Redis on port 6379
# - Server on port 3001
# - Client on port 5173
```

### 5. Run Manually

**Terminal 1 - Server:**
```bash
cd server
npm run dev
```

**Terminal 2 - Client:**
```bash
cd client
npm run dev
```

Visit `http://localhost:5173` in your browser.

## Project Structure

```
DanceAvatar/
├── server/                 # Backend API
│   ├── src/
│   │   ├── controllers/    # Route handlers
│   │   ├── services/       # Business logic
│   │   ├── models/         # Prisma models
│   │   ├── middleware/     # Auth, validation, etc.
│   │   ├── queues/         # BullMQ job processors
│   │   ├── utils/          # Helpers
│   │   └── app.ts          # Express app setup
│   ├── prisma/
│   │   └── schema.prisma   # Database schema
│   ├── tests/              # Unit tests
│   └── package.json
├── client/                 # Frontend React app
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── store/          # Zustand stores
│   │   ├── hooks/          # Custom hooks
│   │   ├── utils/          # Helpers
│   │   └── App.tsx
│   └── package.json
├── docker-compose.yml      # Local dev environment
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `GET /api/v1/auth/me` - Get current user

### Avatars
- `POST /api/v1/upload-photos` - Upload 4-5 photos for avatar generation
- `GET /api/v1/avatar/:id/status` - Check avatar generation status
- `POST /api/v1/avatar/:id/generate-motion` - Generate motion animation

### Commands
- `POST /api/v1/command` - Process voice/text command

### Assets
- `GET /api/v1/assets/:file` - Get signed S3 URL for asset

See `server/openapi.yaml` for full API documentation.

## Testing

### Backend Tests
```bash
cd server
npm test
```

### Frontend Tests
```bash
cd client
npm test
```

## Demo Script

1. **Register/Login**: Create an account or login
2. **Upload Photos**: Go to upload page, select 4-5 full-body photos
3. **Wait for Avatar**: Monitor status until avatar is ready
4. **View Avatar**: 3D viewer loads automatically
5. **Issue Command**: Click microphone button and say "dance" or type "dance" in text input
6. **Watch Animation**: Avatar performs the requested action

## Deployment

### Frontend (Vercel)
```bash
cd client
vercel deploy
```

### Backend (AWS ECS/Fargate or Render)
1. Build Docker image: `docker build -t danceavatar-server ./server`
2. Push to ECR or Docker Hub
3. Deploy to ECS Fargate or Render
4. Set environment variables in deployment platform

See `DEPLOYMENT.md` for detailed instructions.

## Privacy & Security

- All uploaded photos are stored encrypted in S3 with private ACL
- Photos are only used for avatar generation
- Users can delete their avatars and associated data
- Rate limiting on all endpoints
- Input sanitization and validation

## Self-Hosted Avatar Pipeline

If you prefer to avoid third-party APIs, see `SELF_HOSTED.md` for instructions on running PIFuHD or NeRF pipelines locally.

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.

