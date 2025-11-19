import api from '../utils/api';
import { Avatar } from '../store/avatarStore';

export interface UploadPhotosResponse {
  avatarId: string;
  status: string;
  message: string;
}

export interface AvatarStatusResponse {
  id: string;
  status: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
  meta: any;
}

export interface GenerateMotionResponse {
  motionJobId: string;
  status: string;
  animationUrl: string | null;
  action: string;
  createdAt: string;
}

export const avatarService = {
  uploadPhotos: async (files: File[]): Promise<UploadPhotosResponse> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('photos', file);
    });

    const response = await api.post<UploadPhotosResponse>(
      '/avatar/upload-photos',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  getAvatarStatus: async (avatarId: string): Promise<AvatarStatusResponse> => {
    const response = await api.get<AvatarStatusResponse>(
      `/avatar/${avatarId}/status`
    );
    return response.data;
  },

  generateMotion: async (
    avatarId: string,
    params: {
      action: string;
      style?: string;
      speed?: number;
      duration?: number;
      motionClip?: string;
    }
  ): Promise<GenerateMotionResponse> => {
    const response = await api.post<GenerateMotionResponse>(
      `/avatar/${avatarId}/generate-motion`,
      params
    );
    return response.data;
  },
};

