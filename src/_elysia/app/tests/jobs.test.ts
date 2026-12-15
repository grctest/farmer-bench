import { describe, expect, test } from 'bun:test';
import { childEnvironment } from '../src/jobs/environment.ts';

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
