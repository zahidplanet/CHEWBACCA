import type { GraphModel } from "@tensorflow/tfjs";
import type { ClassScore, SoundType } from "./types";
import {
  DOG_CLASS_MAP,
  YAMNET_CLASS_MAP_URLS,
  YAMNET_MODEL_URLS,
} from "./constants";
import { getTf } from "./tf";

export interface YamnetResult {
  /** name-mapped dog scores per SoundType (max over that type's classes) */
  soundScores: Partial<Record<SoundType, number>>;
  /** top 5 raw classes for context/debug */
  topClasses: ClassScore[];
}

interface Loaded {
  model: GraphModel;
  classNames: string[];
  /** class index → SoundType for dog-relevant classes */
  dogIndices: Map<number, SoundType>;
}

let loadedPromise: Promise<Loaded> | null = null;

async function fetchFirst(urls: string[]): Promise<string> {
  let lastError: unknown;
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.text();
      lastError = new Error(`${url}: ${res.status}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

/** class map CSV: index,mid,display_name (display names may be quoted, e.g. "Whimper (dog)") */
function parseClassMap(csv: string): string[] {
  const names: string[] = [];
  for (const line of csv.split("\n").slice(1)) {
    if (!line.trim()) continue;
    const match = line.match(/^(\d+),[^,]*,(.*)$/);
    if (!match) continue;
    names[Number(match[1])] = match[2].replace(/^"|"$/g, "").trim();
  }
  return names;
}

export function loadYamnet(): Promise<Loaded> {
  if (!loadedPromise) {
    loadedPromise = (async () => {
      const tf = await getTf();

      let model: GraphModel | null = null;
      let lastError: unknown;
      for (const source of YAMNET_MODEL_URLS) {
        try {
          model = await tf.loadGraphModel(source.url, {
            fromTFHub: source.fromTFHub,
          });
          break;
        } catch (err) {
          lastError = err;
        }
      }
      if (!model) throw lastError;

      const classNames = parseClassMap(await fetchFirst(YAMNET_CLASS_MAP_URLS));
      const dogIndices = new Map<number, SoundType>();
      classNames.forEach((name, index) => {
        const mapped = DOG_CLASS_MAP[name];
        if (mapped) dogIndices.set(index, mapped);
      });
      if (dogIndices.size === 0) {
        throw new Error("yamnet class map missing dog classes");
      }

      return { model, classNames, dogIndices };
    })();
    loadedPromise.catch(() => {
      // allow a retry on the next call instead of caching the failure forever
      loadedPromise = null;
    });
  }
  return loadedPromise;
}

/** Classify a 16kHz float32 waveform window. */
export async function classify(waveform16k: Float32Array): Promise<YamnetResult> {
  const tf = await getTf();
  const { model, classNames, dogIndices } = await loadYamnet();

  const scores = tf.tidy(() => {
    const input = tf.tensor1d(waveform16k);
    const output = model.execute(input);
    // YAMNet's graph model outputs [scores, embeddings, spectrogram] — scores
    // is [nFrames, 521]; mean-pool over frames.
    const scoresTensor = Array.isArray(output) ? output[0] : output;
    return (scoresTensor as ReturnType<typeof tf.tensor2d>).mean(0);
  });

  try {
    const data = (await scores.data()) as Float32Array;

    const soundScores: Partial<Record<SoundType, number>> = {};
    dogIndices.forEach((soundType, index) => {
      const score = data[index] ?? 0;
      if (score > (soundScores[soundType] ?? 0)) {
        soundScores[soundType] = score;
      }
    });

    const topClasses: ClassScore[] = Array.from(data)
      .map((score, index) => ({ name: classNames[index] ?? `#${index}`, score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return { soundScores, topClasses };
  } finally {
    scores.dispose();
  }
}
