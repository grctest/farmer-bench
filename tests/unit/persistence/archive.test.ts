import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildRunArchive,
  verifyRunArchive,
  verifyRunArchiveManifest,
  writeRunArchiveManifest,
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
      await writeRunArchiveManifest(dir, 'run-1');
      expect(await verifyRunArchiveManifest(dir, 'run-1')).toBe(true);

      const alteredEntry = {
        ...archive,
        entries: archive.entries.map((entry, index) =>
          index === 0 ? { ...entry, size: entry.size + 1 } : entry,
        ),
      };
      expect(await verifyRunArchive(dir, alteredEntry)).toBe(false);
      expect(
        await verifyRunArchive(dir, { ...archive, runId: 'other-run' }),
      ).toBe(false);

      writeFileSync(join(dir, 'a.txt'), 'tampered');
      expect(await verifyRunArchive(dir, archive)).toBe(false);
      expect(await verifyRunArchiveManifest(dir, 'run-1')).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
