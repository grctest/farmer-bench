import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildRunArchive,
  verifyRunArchive,
} from '../../../src/farmbench/persistence/archive.ts';

describe('run archive', () => {
  test('builds and verifies an archive manifest', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'arch-'));
    try {
      mkdirSync(join(dir, 'sub'));
      writeFileSync(join(dir, 'a.txt'), 'hello');
      writeFileSync(join(dir, 'sub', 'b.txt'), 'world');
      const archive = await buildRunArchive(dir, 'run-1');
      expect(archive.entries).toHaveLength(2);
      expect(await verifyRunArchive(dir, archive)).toBe(true);

      writeFileSync(join(dir, 'a.txt'), 'tampered');
      expect(await verifyRunArchive(dir, archive)).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
