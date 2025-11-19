# DanceAvatar Demo Script

This guide walks you through testing the DanceAvatar application end-to-end.

## Prerequisites

1. Ensure all services are running:
   ```bash
   docker-compose up -d
   ```

2. Or run manually:
   - Backend: `cd server && npm run dev`
   - Frontend: `cd client && npm run dev`

3. Make sure you have:
   - PostgreSQL running (or use Docker)
   - Redis running (or use Docker)
   - AWS S3 bucket configured
   - API keys set in environment variables

## Step-by-Step Demo

### 1. Register/Login

1. Open browser to `http://localhost:5173`
2. Click "Get Started" or navigate to `/register`
3. Create an account:
   - Email: `demo@example.com`
   - Password: `demo123456`
4. Click "Register"
5. You should be redirected to `/upload`

### 2. Upload Photos

1. On the upload page, prepare 4-5 full-body photos
2. Drag and drop photos or click to select
3. Verify all photos are visible in preview
4. Check the consent checkbox
5. Click "Upload & Generate Avatar"
6. You should see:
   - Progress indicator
   - Status updates (PENDING → PROCESSING → READY)
   - Automatic redirect to viewer when ready

### 3. View Avatar

1. Once avatar is ready, you'll be redirected to `/viewer/{avatarId}`
2. You should see:
   - 3D avatar rendered in the viewer
   - Orbit controls (drag to rotate, scroll to zoom)
   - Quick action buttons (Dance, Walk, Wave, Pose, Idle)

### 4. Test Voice Command

1. Click "Start Recording" button
2. Say a command: "dance", "walk forward", "hands up", etc.
3. Click "Stop Recording"
4. You should see:
   - Recognized text displayed
   - Parsed action shown
   - Animation URL returned
   - Avatar starts animating

### 5. Test Text Command

1. Type a command in the text field:
   - "dance karo, thoda fast, 8 seconds"
   - "walk forward slowly"
   - "hip hop dance"
   - "wave hello"
2. Click "Send" or press Enter
3. Avatar should perform the action

### 6. Test Quick Actions

1. Click any quick action button (Dance, Walk, Wave, etc.)
2. Avatar should immediately start the animation

### 7. Admin Dashboard

1. Navigate to `/admin`
2. View:
   - List of all avatars
   - Command logs
   - Status of each avatar

## Expected API Responses

### Upload Photos
```json
{
  "avatarId": "clx1234567890",
  "status": "PENDING",
  "message": "Photos uploaded. Avatar generation started."
}
```

### Avatar Status
```json
{
  "id": "clx1234567890",
  "status": "READY",
  "avatarUrl": "https://s3.amazonaws.com/...",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:05:00Z"
}
```

### Command Response
```json
{
  "commandId": "clx9876543210",
  "commandText": "dance",
  "parsedAction": {
    "action": "dance",
    "style": "default",
    "speed": 1.0,
    "duration": 5
  },
  "animationUrl": "https://s3.amazonaws.com/...",
  "motionJobId": "clx1111111111",
  "status": "READY"
}
```

## Troubleshooting

### Avatar generation fails
- Check API keys are set correctly
- Verify S3 bucket permissions
- Check server logs: `docker-compose logs server`

### Voice command not working
- Ensure microphone permissions are granted
- Check browser console for errors
- Verify OpenAI API key is set

### 3D viewer not loading
- Check browser console for WebGL errors
- Verify avatar URL is accessible
- Ensure GLB file is valid

### Database connection errors
- Verify PostgreSQL is running
- Check DATABASE_URL in environment
- Run migrations: `cd server && npx prisma migrate dev`

## Testing with cURL

### Register
```bash
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123456"}'
```

### Login
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123456"}'
```

### Upload Photos (with token)
```bash
curl -X POST http://localhost:3001/api/v1/avatar/upload-photos \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "photos=@photo1.jpg" \
  -F "photos=@photo2.jpg" \
  -F "photos=@photo3.jpg" \
  -F "photos=@photo4.jpg"
```

### Process Text Command
```bash
curl -X POST http://localhost:3001/api/v1/command \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "text",
    "payload": "dance",
    "avatarId": "YOUR_AVATAR_ID"
  }'
```

## Performance Benchmarks

- Photo upload: ~2-5 seconds per photo
- Avatar generation: ~30-120 seconds (depends on API)
- Motion generation: ~10-30 seconds
- Voice transcription: ~2-5 seconds
- Command parsing: ~1-3 seconds

## Next Steps

- Try different commands and see how the LLM parses them
- Test with different avatar styles
- Experiment with animation speeds and durations
- Check admin dashboard for logs and analytics

