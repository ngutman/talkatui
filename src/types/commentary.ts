export type CommentaryTone = 'hype' | 'shock' | 'sass' | 'chill' | 'panic';

export interface CommentaryLine {
  id: string;
  sessionId: string;
  projectName: string;
  text: string;
  timestamp: Date;
  tone: CommentaryTone;
}
