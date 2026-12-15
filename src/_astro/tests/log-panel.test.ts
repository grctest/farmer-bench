import { describe, expect, test } from 'bun:test';
import { parseLogLine } from '../src/components/ai/log-panel.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#log-panel]]
const AT = '2026-01-01T00:00:00.000Z';

describe('log line parsing', () => {
  test('parses JSON logger records into structured rows', () => {
    expect(
      parseLogLine({
        seq: 1,
        stream: 'stderr',
        at: AT,
        line: JSON.stringify({
          timestamp: AT,
          level: 'warn',
          message: 'season started',
          tool: 'season-1',
        }),
      }),
    ).toMatchObject({
      level: 'warn',
      message: 'season started',
      tool: 'season-1',
    });
  });

  test('keeps non-JSON and unknown-level lines readable', () => {
    expect(
      parseLogLine({ seq: 2, stream: 'stdout', at: AT, line: 'plain result' }),
    ).toMatchObject({ level: 'raw', message: 'plain result' });
    expect(
      parseLogLine({
        seq: 3,
        stream: 'stderr',
        at: AT,
        line: '{"message":"no level"}',
      }),
    ).toMatchObject({ level: 'info', message: 'no level' });
    expect(
      parseLogLine({ seq: 4, stream: 'stderr', at: AT, line: '{not json' }),
    ).toMatchObject({ level: 'raw', message: '{not json' });
  });
});
