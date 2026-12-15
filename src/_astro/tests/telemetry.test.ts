import { describe, expect, test } from 'bun:test';
import {
  EMPTY_TELEMETRY,
  parseTelemetrySnapshot,
  recordTelemetry,
  summarizeTelemetry,
} from '../src/game/telemetry.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#telemetry]]
describe('telemetry', () => {
  test('counts events and stamps the first action and harvest once', () => {
    const at = '2026-01-01T00:00:00.000Z';
    let snapshot = recordTelemetry(EMPTY_TELEMETRY, 'action_chosen', 2, at);
    snapshot = recordTelemetry(snapshot, 'action_chosen', 4, at);
    snapshot = recordTelemetry(snapshot, 'harvest', 5, at);
    snapshot = recordTelemetry(snapshot, 'harvest', 6, at);
    expect(snapshot.counts['action_chosen']).toBe(2);
    expect(snapshot.counts['harvest']).toBe(2);
    expect(snapshot.firstActionDay).toBe(2);
    expect(snapshot.firstHarvestDay).toBe(5);
    expect(snapshot.startedAt).toBe(at);
  });

  test('parses a stored snapshot and rejects hostile values', () => {
    expect(
      parseTelemetrySnapshot({
        counts: { action_chosen: 3, harvest: -1, bogus: 9 },
        firstActionDay: 1.9,
        startedAt: 'x',
        lastAt: 7,
      }),
    ).toEqual({
      counts: { action_chosen: 3 },
      firstActionDay: 1,
      startedAt: 'x',
    });
    expect(parseTelemetrySnapshot(null)).toBe(EMPTY_TELEMETRY);
    expect(parseTelemetrySnapshot('text')).toBe(EMPTY_TELEMETRY);
  });

  test('summarises only recorded rows, with labels', () => {
    const rows = summarizeTelemetry(
      recordTelemetry(EMPTY_TELEMETRY, 'panel_opened', 1),
    );
    expect(rows).toEqual([{ label: 'Panels opened', value: '1' }]);
    expect(summarizeTelemetry(EMPTY_TELEMETRY)).toEqual([]);
  });
});
