import { useState, useRef, useEffect } from 'react';
import { Button, Box, Typography, TextField, Paper, Alert } from '@mui/material';
import { Mic, Stop, Send } from '@mui/icons-material';
import { commandService } from '../services/commandService';

interface VoiceCommandProps {
  avatarId: string | null;
  onCommandResult: (result: any) => void;
}

export default function VoiceCommand({ avatarId, onCommandResult }: VoiceCommandProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [commandText, setCommandText] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });

      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        
        // Convert to base64
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          await processCommand('voice', base64Audio);
        };
        reader.readAsDataURL(audioBlob);

        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      setError('');
    } catch (err) {
      setError('Microphone access denied. Please allow microphone access.');
      console.error('Error accessing microphone:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processCommand = async (type: 'voice' | 'text', payload: string) => {
    setProcessing(true);
    setError('');

    try {
      const result = await commandService.processCommand({
        type,
        payload,
        avatarId,
      });

      setCommandText(result.commandText);
      onCommandResult(result);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Command processing failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleTextCommand = () => {
    if (!commandText.trim()) {
      setError('Please enter a command');
      return;
    }
    processCommand('text', commandText);
  };

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Typography variant="h6" gutterBottom>
        Voice & Text Commands
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <Button
          variant={isRecording ? 'contained' : 'outlined'}
          color={isRecording ? 'error' : 'primary'}
          startIcon={isRecording ? <Stop /> : <Mic />}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={processing}
        >
          {isRecording ? 'Stop Recording' : 'Start Recording'}
        </Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 2 }}>
        <TextField
          fullWidth
          label="Or type a command"
          value={commandText}
          onChange={(e) => setCommandText(e.target.value)}
          placeholder="e.g., dance, walk forward, hands up"
          disabled={processing}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              handleTextCommand();
            }
          }}
        />
        <Button
          variant="contained"
          startIcon={<Send />}
          onClick={handleTextCommand}
          disabled={processing || !commandText.trim()}
        >
          Send
        </Button>
      </Box>

      {processing && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Processing command...
        </Typography>
      )}
    </Paper>
  );
}

