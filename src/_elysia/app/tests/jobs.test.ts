import { describe, expect, test } from 'bun:test';
import { childEnvironment } from '../src/jobs/environment.ts';
import { drainOutputLines } from '../src/jobs/runner.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#jobs]]
describe('child process environment', () => {
  test('keeps only allowlisted variables', () => {
    const env = childEnvironment('/data', {
      PATH: '/bin',
      HOME: '/home/user',
      SECRET_TOKEN: 'do-not-pass',
      OPENROUTER_API_KEY: 'key',
      OPENCODE_API_KEY: 'opencode-key',
      FARMBENCH_LOG_LEVEL: 'debug',
      OLLAMA_HOST: 'http://localhost:11434',
    });
    expect(env).toEqual({
      PATH: '/bin',
      HOME: '/home/user',
      OPENROUTER_API_KEY: 'key',
      OPENCODE_API_KEY: 'opencode-key',
      FARMBENCH_LOG_LEVEL: 'debug',
      OLLAMA_HOST: 'http://localhost:11434',
      FARMBENCH_DATA_DIR: '/data',
    });
    expect(env['SECRET_TOKEN']).toBeUndefined();
  });

  test('forces the configured data directory', () => {
    const env = childEnvironment('/data', {
      FARMBENCH_DATA_DIR: '/somewhere/else',
    });
    expect(env['FARMBENCH_DATA_DIR']).toBe('/data');
  });

  test('drops undefined values', () => {
    expect(childEnvironment('/data', { PATH: undefined })).toEqual({
      FARMBENCH_DATA_DIR: '/data',
    });
  });
});

describe('job output line buffering', () => {
  test('keeps complete lines and the trailing partial line', () => {
    const lines: string[] = [];
    const rest = drainOutputLines('one\r\ntwo\nthree', (line) =>
      lines.push(line),
    );
    expect(lines).toEqual(['one', 'two']);
    expect(rest).toBe('three');
  });

  test('flushes an oversized line instead of buffering it forever', () => {
    const lines: string[] = [];
    const source = 'x'.repeat(200_000);
    const rest = drainOutputLines(source, (line) => lines.push(line));
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((line) => line.length <= 65_536)).toBe(true);
    expect(rest.length).toBeLessThanOrEqual(65_536);
    expect(lines.join('') + rest).toBe(source);
  });
});
