import type { ObjectDetection } from "@tensorflow-models/coco-ssd";
import { DOG_MIN_SCORE } from "./constants";
import { getTf } from "./tf";

export interface DogSighting {
  /** [x, y, width, height] in video pixels */
  box: [number, number, number, number];
  score: number;
  at: number;
}

let modelPromise: Promise<ObjectDetection> | null = null;

export function loadDogModel(): Promise<ObjectDetection> {
  if (!modelPromise) {
    modelPromise = (async () => {
      await getTf();
      const cocoSsd = await import("@tensorflow-models/coco-ssd");
      return cocoSsd.load({ base: "lite_mobilenet_v2" });
    })();
  }
  return modelPromise;
}

/** Detect the largest dog in the current video frame, if any. */
export async function detectDog(
  model: ObjectDetection,
  video: HTMLVideoElement
): Promise<DogSighting | null> {
  const predictions = await model.detect(video);
  const dogs = predictions.filter(
    (p) => p.class === "dog" && p.score >= DOG_MIN_SCORE
  );
  if (dogs.length === 0) return null;
  const largest = dogs.reduce((a, b) =>
    a.bbox[2] * a.bbox[3] >= b.bbox[2] * b.bbox[3] ? a : b
  );
  return {
    box: [largest.bbox[0], largest.bbox[1], largest.bbox[2], largest.bbox[3]],
    score: largest.score,
    at: Date.now(),
  };
}
