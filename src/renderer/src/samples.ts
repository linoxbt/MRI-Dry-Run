// Turns one SDK trace point into a sample, or null when it is missing a part.
// protobuf int64 can arrive as Long; Number() handles both. Timestamps are microseconds.
import type { Sample } from '../../core/trace';

export function toSample(timestamp: unknown, value: unknown): Sample | null {
  const t = Number(timestamp) / 1e6;
  const v = Number(value);
  // A point without a real time or value would draw a fake spike, or a jump to time 0.
  if (timestamp == null || value == null || !(t > 0) || !Number.isFinite(v)) return null;
  return { t, v };
}
