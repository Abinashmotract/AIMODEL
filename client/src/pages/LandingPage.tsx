import { Link } from 'react-router-dom';
import { Button, Container, Typography, Box, Grid, Card, CardContent } from '@mui/material';
import { useAuthStore } from '../store/authStore';
import { Dance, Mic, ViewInAr, Upload } from '@mui/icons-material';

export default function LandingPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated());

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h2" component="h1" gutterBottom fontWeight="bold">
          DanceAvatar
        </Typography>
        <Typography variant="h5" color="text.secondary" gutterBottom>
          Transform photos into controllable 3D avatars
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 2, mb: 4 }}>
          Upload 4-5 full-body photos and control your avatar with voice or text commands
        </Typography>

        {!isAuthenticated ? (
          <Box sx={{ mt: 4 }}>
            <Button
              variant="contained"
              size="large"
              component={Link}
              to="/register"
              sx={{ mr: 2 }}
            >
              Get Started
            </Button>
            <Button
              variant="outlined"
              size="large"
              component={Link}
              to="/login"
            >
              Login
            </Button>
          </Box>
        ) : (
          <Box sx={{ mt: 4 }}>
            <Button
              variant="contained"
              size="large"
              component={Link}
              to="/upload"
              startIcon={<Upload />}
            >
              Create Avatar
            </Button>
          </Box>
        )}

        <Grid container spacing={4} sx={{ mt: 8 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Upload sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Upload Photos
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Upload 4-5 full-body photos to generate your 3D avatar
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <ViewInAr sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  3D Avatar
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Get a high-quality GLB format 3D avatar ready for animation
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Mic sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Voice Control
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Control your avatar with voice commands or text input
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Dance sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Real-time Animation
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Watch your avatar perform dances, poses, and movements
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
}

