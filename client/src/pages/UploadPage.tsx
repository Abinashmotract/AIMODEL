import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  Button,
  Typography,
  Alert,
  Paper,
  LinearProgress,
  Grid,
  Card,
  CardMedia,
  IconButton,
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import { Delete, CloudUpload } from '@mui/icons-material';
import { useDropzone } from 'react-dropzone';
import { avatarService } from '../services/avatarService';
import { useAvatarStore } from '../store/avatarStore';

export default function UploadPage() {
  const navigate = useNavigate();
  const addAvatar = useAvatarStore((state) => state.addAvatar);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [avatarId, setAvatarId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = [...files, ...acceptedFiles].slice(0, 5);
    setFiles(newFiles);
    
    // Create previews
    const newPreviews = newFiles.map((file) => URL.createObjectURL(file));
    setPreviews(newPreviews);
  }, [files]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
    },
    maxFiles: 5,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    setFiles(newFiles);
    setPreviews(newPreviews);
    // Revoke object URLs
    URL.revokeObjectURL(previews[index]);
  };

  const handleUpload = async () => {
    if (files.length < 4) {
      setError('Please upload at least 4 photos');
      return;
    }

    if (!consent) {
      setError('Please confirm consent to upload photos');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const response = await avatarService.uploadPhotos(files);
      setAvatarId(response.avatarId);
      setStatus(response.status);
      
      // Poll for status
      const pollStatus = setInterval(async () => {
        try {
          const statusResponse = await avatarService.getAvatarStatus(response.avatarId);
          setStatus(statusResponse.status);
          
          if (statusResponse.status === 'READY') {
            clearInterval(pollStatus);
            addAvatar({
              id: statusResponse.id,
              status: statusResponse.status as any,
              avatarUrl: statusResponse.avatarUrl || undefined,
              createdAt: statusResponse.createdAt,
              updatedAt: statusResponse.updatedAt,
              meta: statusResponse.meta,
            });
            navigate(`/viewer/${response.avatarId}`);
          } else if (statusResponse.status === 'FAILED') {
            clearInterval(pollStatus);
            setError('Avatar generation failed. Please try again.');
          }
        } catch (err) {
          console.error('Status check error:', err);
        }
      }, 3000);

      // Cleanup after 5 minutes
      setTimeout(() => clearInterval(pollStatus), 5 * 60 * 1000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Upload Photos
        </Typography>
        <Typography variant="body1" color="text.secondary" gutterBottom>
          Upload 4-5 full-body photos to generate your 3D avatar
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mt: 2, mb: 2 }}>
            {error}
          </Alert>
        )}

        <Paper
          {...getRootProps()}
          sx={{
            p: 4,
            mt: 3,
            border: '2px dashed',
            borderColor: isDragActive ? 'primary.main' : 'grey.300',
            cursor: 'pointer',
            textAlign: 'center',
          }}
        >
          <input {...getInputProps()} />
          <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            {isDragActive ? 'Drop photos here' : 'Drag & drop photos here'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            or click to select files (4-5 photos, max 10MB each)
          </Typography>
        </Paper>

        {files.length > 0 && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Selected Photos ({files.length}/5)
            </Typography>
            <Grid container spacing={2}>
              {files.map((file, index) => (
                <Grid item xs={6} sm={4} key={index}>
                  <Card>
                    <CardMedia
                      component="img"
                      height="200"
                      image={previews[index]}
                      alt={`Preview ${index + 1}`}
                    />
                    <Box sx={{ display: 'flex', justifyContent: 'center', p: 1 }}>
                      <IconButton
                        size="small"
                        onClick={() => removeFile(index)}
                        color="error"
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        <FormControlLabel
          control={
            <Checkbox
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
          }
          label="I consent to upload these photos for avatar generation. Photos will be used only for creating the 3D avatar and can be deleted at any time."
          sx={{ mt: 3 }}
        />

        {uploading && (
          <Box sx={{ mt: 3 }}>
            <LinearProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {status === 'PENDING' && 'Uploading photos...'}
              {status === 'PROCESSING' && 'Generating avatar...'}
              {status === 'READY' && 'Avatar ready!'}
            </Typography>
          </Box>
        )}

        <Button
          variant="contained"
          size="large"
          fullWidth
          onClick={handleUpload}
          disabled={files.length < 4 || !consent || uploading}
          sx={{ mt: 3 }}
        >
          {uploading ? 'Processing...' : 'Upload & Generate Avatar'}
        </Button>
      </Box>
    </Container>
  );
}

