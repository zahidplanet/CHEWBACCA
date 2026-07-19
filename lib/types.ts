export type SoundType = "howl" | "bark" | "whine" | "growl" | "other";
export type TimeOfDayBucket = "morning" | "afternoon" | "evening" | "night";

export interface ClassScore {
  name: string;
  score: number;
}

export interface Detection {
  id: string;
  soundType: SoundType;
  /** top raw YAMNet classes at the event's peak */
  topClasses: ClassScore[];
  /** 0–1 peak dog-score during the event */
  confidence: number;
  durationMs: number;
  /** epoch ms */
  timestamp: number;
  dogVisible: boolean;
  demo?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "dog" | "user" | "system";
  text: string;
  detectionId?: string;
  soundType?: SoundType;
  confidence?: number;
  durationMs?: number;
  createdAt: number;
  streaming?: boolean;
  /** set when the user corrected this translation */
  correctedByEntryId?: string;
}

export interface VocabularyEntry {
  id: string;
  soundType: SoundType;
  timeOfDayBucket: TimeOfDayBucket;
  originalTranslation: string;
  correctedTranslation: string;
  /** "she does this when the mail truck comes" */
  note?: string;
  createdAt: number;
  /** bumped when injected into a prompt; used for top-N selection */
  useCount: number;
}

export interface DogProfile {
  name: string;
  appearance?: string;
  breedGuess?: string;
  vibe?: string;
  personalityNotes: string[];
  /** downscaled snapshot thumbnail */
  photoDataUrl?: string;
  createdAt: number;
  updatedAt: number;
}

/** a recent vocal event summarized for prompt context */
export interface RecentEvent {
  soundType: SoundType;
  secondsAgo: number;
  durationMs: number;
}

export interface TranslateContext {
  localTime: string;
  timeOfDayBucket: TimeOfDayBucket;
  dogVisible: boolean;
  recentEvents: RecentEvent[];
  profile: DogProfile;
  vocabulary: VocabularyEntry[];
  recentMessages: { text: string; corrected?: string }[];
}

export interface TranslateRequest {
  detection: Pick<
    Detection,
    "soundType" | "confidence" | "durationMs" | "timestamp" | "topClasses"
  >;
  context: TranslateContext;
  mock?: boolean;
}

export type ListeningState =
  | "idle"
  | "loading-model"
  | "listening"
  | "error"
  | "unsupported";
