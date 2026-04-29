export interface Caption {
  text: string;
  start: number; // in seconds
  end: number;   // in seconds
}

export interface Scene {
  id: string;
  order: number;
  description: string;
  script: string;
  visualPrompt: string;
  imageUrl?: string;
  duration: number; // in seconds
  captions?: Caption[];
  mood?: string;
}

export interface StoryboardState {
  title: string;
  concept: string;
  audioUrl?: string;
  scenes: Scene[];
  status: 'idle' | 'generating' | 'ready' | 'error';
  currentSceneIndex: number;
  settings: {
    showCaptions: boolean;
    captionPosition: 'top' | 'middle' | 'bottom';
  };
}
