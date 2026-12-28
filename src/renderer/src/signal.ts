import {
  SmartSpectraSDK,
  MetricType,
  ProcessingStatus,
  SmartSpectraErrorCode,
  ValidationCode,
  breathingMetrics,
} from '@smartspectra/node-sdk/renderer';
import { decodeMetrics } from '@smartspectra/node-sdk/messages';
import type { Sample } from '../../core/trace';
import { toSample } from './samples';

export interface SignalHandlers {
  chest(s: Sample): void;
  belly(s: Sample): void;
  rate(v: { bpm: number; confidence: number; stable: boolean }): void;
  talking(on: boolean): void;
  view(ok: boolean, code: number, hint: string): void;
  status(s: number): void;
  stream(s: MediaStream): void;
  error(code: number, message: string, retryable: boolean): void;
}

export function createSignal(apiKey: string, h: SignalHandlers, withTalking = true) {
  const sdk = new SmartSpectraSDK({
    apiKey,
    requestedMetrics: withTalking
      ? [...breathingMetrics, MetricType.TALKING]
      : [...breathingMetrics],
    enableTelemetry: false,
  });
  // One handler per event: registering again replaces the first.
  sdk.on('metrics', (buf) => {
    const m = decodeMetrics(buf);
    for (const s of m.breathing?.upperTrace ?? []) {
      const x = toSample(s.timestamp, s.value);
      if (x) h.chest(x);
    }
    for (const s of m.breathing?.lowerTrace ?? []) {
      const x = toSample(s.timestamp, s.value);
      if (x) h.belly(x);
    }
    const r = m.breathing?.rate?.at(-1);
    if (r) h.rate({ bpm: r.value ?? 0, confidence: r.confidence ?? 0, stable: !!r.stable });
    const k = m.face?.talking?.at(-1);
    if (k) h.talking(!!k.detected);
  });
  sdk.on('validationStatus', (code, _ts, hint) => h.view(code === ValidationCode.kOk, code, hint));
  sdk.on('processingStatus', (s) => h.status(s));
  sdk.on('streamAvailable', (s) => h.stream(s));
  sdk.on('error', (code, message, retryable) => h.error(code, message, retryable));
  return sdk;
}
export { ProcessingStatus, SmartSpectraErrorCode };
