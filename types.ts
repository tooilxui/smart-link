export interface LinkItem {
  id: string;
  url: string;
  title: string;
  summary: string;
  tags: string[];
  createdAt: number;
}

export interface ProcessingItem {
  id: string;
  url: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  error?: string;
}

export interface AIAnalysisResult {
  title: string;
  summary: string;
  tags: string[];
}

export type ViewMode = 'grid' | 'list';

export interface SyncConfig {
  sheetUrl: string;
  lastSync: string | null;
}
