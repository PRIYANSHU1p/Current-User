
export enum Priority {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High'
}

export type Language = 'en' | 'hi' | 'hinglish';

export interface Task {
  id: string;
  title: string;
  time: string;
  date: string;
  priority: Priority;
  completed: boolean;
  createdAt: string;
  alertAudio?: string; // URL from Storage
  alertTriggered?: boolean;
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  starDate: string;
  createdAt: string;
}

export interface Wallpaper {
  id: string;
  name: string;
  data: string; // URL from Storage
  type: 'video' | 'image';
  createdAt: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export type ViewType = 'dashboard' | 'missionHub' | 'journal' | 'aether';

/**
 * Interface representing the complete user profile structure for Firestore persistence.
 */
export interface UserProfile {
  tasks: Task[];
  journals: JournalEntry[];
  wallpapers: Wallpaper[];
  activeWallpaperId: string | null;
  language: Language;
  audio?: {
    url: string;
    enabled: boolean;
    name?: string;
    updatedAt: string;
  };
}
