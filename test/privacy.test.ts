// P2 proof: reads the options the app passes to the SmartSpectra SDK.
import { describe, it, expect, vi } from 'vitest';

const seen: Record<string, unknown>[] = [];
vi.mock('@smartspectra/node-sdk/renderer', () => {
  class SmartSpectraSDK {
    constructor(opts: Record<string, unknown>) {
      seen.push(opts);
    }
    on() {}
    start() {}
    stop() {}
  }
  return {
    SmartSpectraSDK,
    MetricType: { TALKING: 'TALKING' },
    ProcessingStatus: {},
    SmartSpectraErrorCode: {},
    ValidationCode: {},
    breathingMetrics: ['UPPER', 'LOWER', 'RATE'],
  };
});
vi.mock('@smartspectra/node-sdk/messages', () => ({ decodeMetrics: () => ({}) }));

describe('SDK options', () => {
  it('turns telemetry off, with and without talking detection', async () => {
    const { createSignal } = await import('../src/renderer/src/signal');
    const h = { chest() {}, belly() {}, rate() {}, talking() {}, view() {}, status() {}, stream() {}, error() {} };
    createSignal('test-key', h);
    createSignal('test-key', h, false);
    expect(seen).toHaveLength(2);
    for (const o of seen) expect(o.enableTelemetry).toBe(false);
    console.log(`RESULT: enableTelemetry is false in ${seen.length} of ${seen.length} SDK setups`);
  });
});
