/** Fixed-size sliding window of the most recent audio samples. */
export class RingBuffer {
  private buffer: Float32Array;
  private written = 0;

  constructor(private readonly size: number) {
    this.buffer = new Float32Array(size);
  }

  push(samples: Float32Array): void {
    if (samples.length >= this.size) {
      this.buffer.set(samples.subarray(samples.length - this.size));
    } else {
      this.buffer.copyWithin(0, samples.length);
      this.buffer.set(samples, this.size - samples.length);
    }
    this.written += samples.length;
  }

  /** true once a full window has flowed through */
  get full(): boolean {
    return this.written >= this.size;
  }

  /** copy of the current window, oldest→newest */
  snapshot(): Float32Array {
    return this.buffer.slice();
  }
}
