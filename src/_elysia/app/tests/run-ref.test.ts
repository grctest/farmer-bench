import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listRunIdentities } from '../src/paths.ts';
import { assertContained, decodeRunRef, encodeRunRef } from '../src/run-ref.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#run-ref]]
const identity = { provider: 'human', modelKey: 'alex', runId: 'human-1' };

describe('run references', () => {
  test('round-trips a valid identity', () => {
    expect(decodeRunRef(encodeRunRef(identity))).toEqual(identity);
  });

  test('rejects a path separator in a segment', () => {
    expect(() => encodeRunRef({ ...identity, runId: '../secret' })).toThrow();
  });

  test('rejects a null byte in a segment', () => {
    expect(() =>
      encodeRunRef({ ...identity, modelKey: 'alex\u0000' }),
    ).toThrow();
  });

  test('rejects an overlong segment', () => {
    expect(() =>
      encodeRunRef({ ...identity, runId: 'x'.repeat(129) }),
    ).toThrow();
  });

  test('rejects a reference with extra keys', () => {
    const encoded = Buffer.from(
      JSON.stringify({ ...identity, path: '/etc/passwd' }),
    ).toString('base64url');
    expect(() => decodeRunRef(encoded)).toThrow();
  });

  test('rejects non-JSON payloads', () => {
    expect(() =>
      decodeRunRef(Buffer.from('not json').toString('base64url')),
    ).toThrow();
  });

  test('rejects an oversized reference', () => {
    expect(() => decodeRunRef('a'.repeat(1025))).toThrow();
  });
});

describe('containment', () => {
  test('accepts a child path', () => {
    expect(() => assertContained('/data', '/data/runs/x')).not.toThrow();
  });

  test('rejects a parent path', () => {
    expect(() => assertContained('/data', '/data/../secret')).toThrow();
  });

  test('rejects the root itself', () => {
    expect(() => assertContained('/data', '/data')).toThrow();
  });

  test('rejects an absolute escape', () => {
    expect(() => assertContained('/data', '/etc/passwd')).toThrow();
  });
});

describe('run listing', () => {
  test('lists runs from the encoded on-disk layout', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-runs-'));
    try {
      const directory = join(dataDir, 'runs', '~human', '~alex', '~human-1');
      mkdirSync(directory, { recursive: true });
      expect(await listRunIdentities(dataDir)).toEqual([
        {
          identity: { provider: 'human', modelKey: 'alex', runId: 'human-1' },
          directory,
        },
      ]);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('decodes escaped segments and skips non-canonical entries', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-runs-'));
    try {
      const runsRoot = join(dataDir, 'runs');
      const directory = join(runsRoot, '~human', '~open%20router', '~run%201');
      mkdirSync(directory, { recursive: true });
      mkdirSync(join(runsRoot, 'plain'), { recursive: true });
      mkdirSync(join(runsRoot, '~human', '~broken%ZZ'), { recursive: true });
      const listed = await listRunIdentities(dataDir);
      expect(listed).toEqual([
        {
          identity: {
            provider: 'human',
            modelKey: 'open router',
            runId: 'run 1',
          },
          directory,
        },
      ]);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});
