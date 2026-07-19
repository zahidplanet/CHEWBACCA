import type { SoundType } from "./types";

/* ── Audio / YAMNet ── */

export const YAMNET_SAMPLE_RATE = 16000;
/** YAMNet wants ≥0.975s of 16kHz audio */
export const YAMNET_WINDOW_SAMPLES = 15600;
/** run inference every N ms (skip-if-busy) */
export const YAMNET_TICK_MS = 500;

/** local-first, CDN fallback (chained in lib/yamnet.ts).
 * fromTFHub entries use the hub URL form (loader appends model.json?tfjs-format=file). */
export const YAMNET_MODEL_URLS: { url: string; fromTFHub?: boolean }[] = [
  { url: "/models/yamnet/model.json" },
  { url: "https://tfhub.dev/google/tfjs-model/yamnet/tfjs/1", fromTFHub: true },
  { url: "https://www.kaggle.com/models/google/yamnet/TfJs/tfjs/1", fromTFHub: true },
];
export const YAMNET_CLASS_MAP_URLS = [
  "/models/yamnet/yamnet_class_map.csv",
  "https://raw.githubusercontent.com/tensorflow/models/master/research/audioset/yamnet/yamnet_class_map.csv",
];

/** AudioSet display names → CHEWBACCA sound types (indices resolved by name at load) */
export const DOG_CLASS_MAP: Record<string, SoundType> = {
  Howl: "howl",
  Bark: "bark",
  "Bow-wow": "bark",
  Yip: "bark",
  "Whimper (dog)": "whine",
  Growling: "growl",
  Dog: "other",
};

/* ── Detection state machine (tunable) ── */

/** dog-score to enter ACTIVE */
export const ONSET_THRESHOLD = 0.25;
/** dog-score to leave ACTIVE (hysteresis) */
export const RELEASE_THRESHOLD = 0.12;
/** score must stay below release this long before the event closes */
export const HANGOVER_MS = 700;
/** discard blips shorter than this */
export const MIN_EVENT_MS = 300;
/** suppress new translations for this long after emitting one */
export const COOLDOWN_MS = 4000;
/** RMS gate — rejects far-field TV noise */
export const MIN_RMS = 0.01;

/* ── Camera / coco-ssd ── */

export const DOG_DETECT_INTERVAL_MS = 200;
export const DOG_MIN_SCORE = 0.5;
/** a sighting younger than this counts as "on camera" */
export const DOG_VISIBLE_TTL_MS = 1500;

/* ── Context sent to the translator ── */

export const MAX_RECENT_EVENTS = 10;
export const MAX_VOCABULARY_IN_PROMPT = 20;
export const MAX_RECENT_MESSAGES_IN_PROMPT = 5;

/* ── Storage ── */

export const STORAGE_KEYS = {
  profile: "chewbacca:v1:profile",
  vocabulary: "chewbacca:v1:vocabulary",
  messages: "chewbacca:v1:messages",
} as const;

export const MAX_STORED_MESSAGES = 200;

export const DEFAULT_DOG_NAME = "Chewbacca";
