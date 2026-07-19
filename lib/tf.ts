import * as tf from "@tensorflow/tfjs";

let readyPromise: Promise<typeof tf> | null = null;

/** Initialize tfjs once: prefer webgl, fall back to cpu. */
export function getTf(): Promise<typeof tf> {
  if (!readyPromise) {
    readyPromise = (async () => {
      try {
        await tf.setBackend("webgl");
      } catch {
        await tf.setBackend("cpu");
      }
      await tf.ready();
      return tf;
    })();
  }
  return readyPromise;
}

export type { Tensor } from "@tensorflow/tfjs";
