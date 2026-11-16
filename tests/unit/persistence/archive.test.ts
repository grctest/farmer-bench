/** Run archive. */
import { describe, expect, test } from 'bun:test';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  buildRunArchive,
  exportRunBundle,
  importRunBundle,
  verifyRunArchive,
  verifyRunArchiveManifest,
  writeRunArchiveManifest,
} from '../../../src/farmbench/persistence/archive.ts';

// @lat: [[unit-persistence#Persistence unit tests#run archive]]
describe('run archive', () => {
  test('builds and verifies an archive manifest', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'arch-'));
    try {
      mkdirSync(join(dir, 'sub'));
      writeFileSync(join(dir, 'a.txt'), 'hello');
      writeFileSync(join(dir, 'sub', 'b.txt'), 'world');
      const archive = await buildRunArchive(dir, 'run-1');
      expect(await buildRunArchive(`${dir}${sep}`, 'run-1')).toEqual(archive);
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

  test('exports and imports a checksum-verified portable bundle', async () => {
    const root = mkdtempSync(join(tmpdir(), 'arch-bundle-'));
    const source = join(root, 'source');
    const destination = join(root, 'imported');
    const bundlePath = join(root, 'run.tar.gz');
    try {
      mkdirSync(join(source, 'session'), { recursive: true });
      writeFileSync(join(source, 'session', 'day.jsonl'), '{"day":1}\n');
      writeFileSync(join(source, 'run.sqlite'), 'saved-run');
      await writeRunArchiveManifest(source, 'run-2');

      const exported = await exportRunBundle(source, bundlePath);
      const imported = await importRunBundle(bundlePath, destination);
      expect(imported).toEqual(exported);
      expect(
        readFileSync(join(destination, 'session', 'day.jsonl'), 'utf8'),
      ).toBe('{"day":1}\n');
      expect(await verifyRunArchiveManifest(destination, 'run-2')).toBe(true);
      await expect(importRunBundle(bundlePath, destination)).rejects.toThrow(
        'destination already exists',
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('rejects bundle content that does not match its saved checksums', async () => {
    const root = mkdtempSync(join(tmpdir(), 'arch-tamper-'));
    const source = join(root, 'source');
    const bundlePath = join(root, 'run.tar.gz');
    const destination = join(root, 'imported');
    try {
      mkdirSync(source);
      writeFileSync(join(source, 'state.json'), '{"ok":true}');
      await writeRunArchiveManifest(source, 'run-3');
      await exportRunBundle(source, bundlePath);

      const sourceTar = new Bun.Archive(await Bun.file(bundlePath).bytes());
      const sourceFiles = await sourceTar.files();
      const tamperedFiles: Record<string, Uint8Array> = {};
      for (const [path, file] of sourceFiles) {
        tamperedFiles[path] =
          path === 'state.json'
            ? new TextEncoder().encode('{"ok":false}')
            : new Uint8Array(await file.arrayBuffer());
      }
      const tampered = new Bun.Archive(tamperedFiles, { compress: 'gzip' });
      await Bun.write(bundlePath, tampered);

      await expect(importRunBundle(bundlePath, destination)).rejects.toThrow(
        'checksum mismatch',
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildRunArchive).not.toBeAny();
expectTypeOf(exportRunBundle).not.toBeAny();
expectTypeOf(importRunBundle).not.toBeAny();
expectTypeOf(verifyRunArchive).not.toBeAny();
expectTypeOf(verifyRunArchiveManifest).not.toBeAny();
expectTypeOf(writeRunArchiveManifest).not.toBeAny();
