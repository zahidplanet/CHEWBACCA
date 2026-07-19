import type { ClassScore, Detection, SoundType } from "../types";
import {
  COOLDOWN_MS,
  HANGOVER_MS,
  MIN_EVENT_MS,
  MIN_RMS,
  ONSET_THRESHOLD,
  RELEASE_THRESHOLD,
} from "../constants";

export interface TickInput {
  /** per-SoundType windowed scores from YAMNet (already name-mapped) */
  soundScores: Partial<Record<SoundType, number>>;
  /** top raw classes for this window (context/debug) */
  topClasses: ClassScore[];
  /** window RMS in [0,1] */
  rms: number;
  /** wall-clock ms */
  now: number;
}

export interface TickResult {
  state: "idle" | "active" | "ending" | "cooldown";
  /** emitted at most once per vocal event */
  detection?: Omit<Detection, "id" | "dogVisible" | "demo">;
  /** current combined dog-score, for the live meter */
  dogScore: number;
}

/**
 * Hysteresis state machine: one howl = one bubble.
 *
 *   IDLE  --score≥onset && rms≥gate-->  ACTIVE
 *   ACTIVE --score<release-->           ENDING (re-arms back to ACTIVE if score returns)
 *   ENDING --below release HANGOVER_MS--> emit + COOLDOWN (or discard if too short)
 *   COOLDOWN --COOLDOWN_MS--> IDLE (events during cooldown are tracked, not emitted)
 */
export class DetectionMachine {
  private state: TickResult["state"] = "idle";
  private startedAt = 0;
  private lastActiveAt = 0;
  private belowSince = 0;
  private cooldownUntil = 0;
  private peakConfidence = 0;
  private peakTopClasses: ClassScore[] = [];
  private scoreSums: Partial<Record<SoundType, number>> = {};

  tick(input: TickInput): TickResult {
    const { soundScores, topClasses, rms, now } = input;
    const dogScore = Math.max(0, ...Object.values(soundScores).filter(isNum));

    switch (this.state) {
      case "idle":
      case "cooldown": {
        if (this.state === "cooldown" && now >= this.cooldownUntil) {
          this.state = "idle";
        }
        if (dogScore >= ONSET_THRESHOLD && rms >= MIN_RMS) {
          const suppressed = this.state === "cooldown";
          this.begin(now, dogScore, soundScores, topClasses);
          // during cooldown we still track the event so recentEvents context
          // stays honest — the emit is swallowed in close()
          this.state = suppressed ? "cooldown" : "active";
          if (suppressed) this.startedAt = 0; // marks it as non-emitting
        }
        return { state: this.state, dogScore };
      }

      case "active": {
        if (dogScore >= RELEASE_THRESHOLD) {
          this.accumulate(now, dogScore, soundScores, topClasses);
        } else {
          this.state = "ending";
          this.belowSince = now;
        }
        return { state: this.state, dogScore };
      }

      case "ending": {
        if (dogScore >= ONSET_THRESHOLD) {
          // the howl wavered but came back — same event
          this.state = "active";
          this.accumulate(now, dogScore, soundScores, topClasses);
          return { state: this.state, dogScore };
        }
        if (now - this.belowSince >= HANGOVER_MS) {
          const detection = this.close(now);
          return { state: this.state, dogScore, detection };
        }
        return { state: this.state, dogScore };
      }
    }
  }

  private begin(
    now: number,
    dogScore: number,
    soundScores: TickInput["soundScores"],
    topClasses: ClassScore[]
  ) {
    this.startedAt = now;
    this.lastActiveAt = now;
    this.peakConfidence = dogScore;
    this.peakTopClasses = topClasses;
    this.scoreSums = { ...soundScores };
  }

  private accumulate(
    now: number,
    dogScore: number,
    soundScores: TickInput["soundScores"],
    topClasses: ClassScore[]
  ) {
    this.lastActiveAt = now;
    if (dogScore > this.peakConfidence) {
      this.peakConfidence = dogScore;
      this.peakTopClasses = topClasses;
    }
    for (const [type, score] of Object.entries(soundScores)) {
      if (!isNum(score)) continue;
      const key = type as SoundType;
      this.scoreSums[key] = (this.scoreSums[key] ?? 0) + score;
    }
  }

  private close(now: number): TickResult["detection"] | undefined {
    const emitting = this.startedAt > 0;
    const durationMs = emitting ? this.lastActiveAt - this.startedAt : 0;
    const startedAt = this.startedAt;

    this.state = "cooldown";
    this.cooldownUntil = now + COOLDOWN_MS;
    this.startedAt = 0;

    if (!emitting || durationMs < MIN_EVENT_MS) {
      if (!emitting) return undefined;
      // too-short blip: no cooldown penalty either
      this.state = "idle";
      this.cooldownUntil = 0;
      return undefined;
    }

    let soundType: SoundType = "other";
    let best = -1;
    for (const [type, sum] of Object.entries(this.scoreSums)) {
      if (isNum(sum) && sum > best) {
        best = sum;
        soundType = type as SoundType;
      }
    }

    return {
      soundType,
      topClasses: this.peakTopClasses.slice(0, 5),
      confidence: this.peakConfidence,
      durationMs,
      timestamp: startedAt,
    };
  }
}

function isNum(v: unknown): v is number {
  return typeof v === "number" && !Number.isNaN(v);
}
