import { create } from 'zustand';

export interface Avatar {
  id: string;
  status: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  meta?: any;
}

interface AvatarState {
  currentAvatar: Avatar | null;
  avatars: Avatar[];
  setCurrentAvatar: (avatar: Avatar | null) => void;
  setAvatars: (avatars: Avatar[]) => void;
  addAvatar: (avatar: Avatar) => void;
  updateAvatar: (id: string, updates: Partial<Avatar>) => void;
}

export const useAvatarStore = create<AvatarState>((set) => ({
  currentAvatar: null,
  avatars: [],
  setCurrentAvatar: (avatar) => set({ currentAvatar: avatar }),
  setAvatars: (avatars) => set({ avatars }),
  addAvatar: (avatar) => set((state) => ({ avatars: [...state.avatars, avatar] })),
  updateAvatar: (id, updates) =>
    set((state) => ({
      avatars: state.avatars.map((a) => (a.id === id ? { ...a, ...updates } : a)),
      currentAvatar:
        state.currentAvatar?.id === id
          ? { ...state.currentAvatar, ...updates }
          : state.currentAvatar,
    })),
}));

