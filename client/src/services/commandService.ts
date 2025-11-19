import api from '../utils/api';

export interface CommandRequest {
  type: 'voice' | 'text';
  payload: string; // text or base64 audio
  avatarId?: string | null;
}

export interface CommandResponse {
  commandId: string;
  commandText: string;
  parsedAction: {
    action: string;
    style?: string;
    speed?: number;
    duration?: number;
  };
  animationUrl: string | null;
  motionJobId?: string;
  status?: string;
}

export const commandService = {
  processCommand: async (request: CommandRequest): Promise<CommandResponse> => {
    const response = await api.post<CommandResponse>('/command', request);
    return response.data;
  },
};

