/** Structured logger. */
import { describe, expect, test } from 'bun:test';
import { createLogger } from '../../src/farmbench/logging.ts';

describe('structured logger', () => {
  test('writes structured JSONL, filters by level, and redacts secrets', () => {
    const lines: string[] = [];
    const logger = createLogger({
      level: 'warn',
      secrets: ['secret-token'],
      writeLine: (line) => lines.push(line),
    });
    logger.log('info', 'filtered');
    logger.log('warn', 'request failed: secret-token', {
      run_id: 'run-1',
      day: 4,
      phase: 'morning',
      request_id: 'secret-token',
    });

    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain('secret-token');
    expect(JSON.parse(lines[0] ?? '{}')).toMatchObject({
      level: 'warn',
      message: 'request failed: [REDACTED]',
      run_id: 'run-1',
      day: 4,
      phase: 'morning',
      request_id: '[REDACTED]',
    });
  });

  test('rejects invalid day context rather than emitting malformed telemetry', () => {
    const logger = createLogger({
      level: 'debug',
      writeLine: () => {},
    });
    expect(() => logger.log('info', 'bad context', { day: -1 })).toThrow(
      RangeError,
    );
  });
});
