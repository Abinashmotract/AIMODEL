import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  Typography,
  Button,
  Paper,
  Alert,
  CircularProgress,
  Grid,
  IconButton,
} from '@mui/material';
import { PlayArrow, Pause, Home, AdminPanelSettings } from '@mui/icons-material';
import AvatarViewer from '../components/AvatarViewer';
import VoiceCommand from '../components/VoiceCommand';
import { avatarService } from '../services/avatarService';
import { useAvatarStore } from '../store/avatarStore';
import { useAuthStore } from '../store/authStore';

export default function ViewerPage() {
  const { avatarId } = useParams<{ avatarId: string }>();
  const navigate = useNavigate();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [animationUrl, setAnimationUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!avatarId) {
      setError('Avatar ID is required');
      setLoading(false);
      return;
    }

    const checkStatus = async () => {
      try {
        const response = await avatarService.getAvatarStatus(avatarId);
        setStatus(response.status);

        if (response.status === 'READY' && response.avatarUrl) {
          setAvatarUrl(response.avatarUrl);
        } else if (response.status === 'PROCESSING' || response.status === 'PENDING') {
          // Poll for status
          setTimeout(checkStatus, 3000);
        } else if (response.status === 'FAILED') {
          setError('Avatar generation failed');
        }
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load avatar');
      } finally {
        setLoading(false);
      }
    };

    checkStatus();
  }, [avatarId]);

  const handleCommandResult = (result: any) => {
    if (result.animationUrl) {
      setAnimationUrl(result.animationUrl);
      setIsPlaying(true);
    }
  };

  const handleQuickAction = async (action: string) => {
    if (!avatarId) return;

    try {
      const response = await avatarService.generateMotion(avatarId, {
        action,
        style: 'default',
        speed: 1.0,
        duration: 5,
      });

      if (response.animationUrl) {
        setAnimationUrl(response.animationUrl);
        setIsPlaying(true);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to generate motion');
    }
  };

  if (loading) {
    return (
      <Container>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
          <CircularProgress />
          <Typography variant="body1" sx={{ ml: 2 }}>
            {status === 'PENDING' && 'Uploading photos...'}
            {status === 'PROCESSING' && 'Generating avatar...'}
            {status === 'READY' && 'Loading avatar...'}
          </Typography>
        </Box>
      </Container>
    );
  }

  if (error && status !== 'PROCESSING' && status !== 'PENDING') {
    return (
      <Container>
        <Alert severity="error" sx={{ mt: 4 }}>
          {error}
        </Alert>
        <Button variant="contained" sx={{ mt: 2 }} onClick={() => navigate('/upload')}>
          Upload New Avatar
        </Button>
      </Container>
    );
  }

  if (!avatarUrl) {
    return (
      <Container>
        <Box sx={{ mt: 4, textAlign: 'center' }}>
          <CircularProgress />
          <Typography variant="h6" sx={{ mt: 2 }}>
            {status === 'PROCESSING' && 'Generating your avatar... This may take a few minutes.'}
            {status === 'PENDING' && 'Processing your photos...'}
          </Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" component="h1">
            Avatar Viewer
          </Typography>
          <Box>
            <Button
              variant="outlined"
              startIcon={<Home />}
              onClick={() => navigate('/')}
              sx={{ mr: 1 }}
            >
              Home
            </Button>
            <Button
              variant="outlined"
              startIcon={<AdminPanelSettings />}
              onClick={() => navigate('/admin')}
            >
              Admin
            </Button>
          </Box>
        </Box>

        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 2 }}>
              <AvatarViewer avatarUrl={avatarUrl} animationUrl={animationUrl} />
              
              <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => handleQuickAction('dance')}
                >
                  Dance
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => handleQuickAction('walk')}
                >
                  Walk
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => handleQuickAction('wave')}
                >
                  Wave
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => handleQuickAction('pose')}
                >
                  Pose
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => handleQuickAction('idle')}
                >
                  Idle
                </Button>
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} md={4}>
            <VoiceCommand avatarId={avatarId || null} onCommandResult={handleCommandResult} />
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
}

