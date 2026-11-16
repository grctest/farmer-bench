/** verify_bundle entrypoint: portable bundle verification without extraction. */
import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  exportRunBundle,
  verifyRunBundle,
  writeRunArchiveManifest,
} from '../../../src/farmbench/persistence/archive.ts';

/** The verify-bundle CLI path validates checksums without a run store. */
// @lat: [[unit-persistence#Persistence unit tests#verify_run_bundle entrypoint]]
describe('verify_run_bundle entrypoint', () => {
  test('returns the manifest for an untampered portable bundle', async () => {
    const root = mkdtempSync(join(tmpdir(), 'verify-bundle-'));
    const source = join(root, 'source');
    const bundlePath = join(root, 'run.tar.gz');
    try {
      mkdirSync(source, { recursive: true });
      writeFileSync(join(source, 'state.json'), '{"ok":true}');
      await writeRunArchiveManifest(source, 'run-verify-1');
      const exported = await exportRunBundle(source, bundlePath);
      // No run store, no engine import, no re-execution: checksums only.
      const verified = await verifyRunBundle(bundlePath);
      expect(verified).toEqual(exported);
      expect(verified.runId).toBe('run-verify-1');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('rejects a bundle whose manifest fails root-hash validation', async () => {
    const root = mkdtempSync(join(tmpdir(), 'verify-bundle-bad-'));
    const source = join(root, 'source');
    const bundlePath = join(root, 'run.tar.gz');
    try {
      mkdirSync(source, { recursive: true });
      writeFileSync(join(source, 'state.json'), '{"ok":true}');
      await writeRunArchiveManifest(source, 'run-verify-2');
      await exportRunBundle(source, bundlePath);

      const sourceTar = new Bun.Archive(await Bun.file(bundlePath).bytes());
      const sourceFiles = await sourceTar.files();
      const rewritten: Record<string, Uint8Array> = {};
      for (const [path, file] of sourceFiles) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        rewritten[path] =
          path === 'archive.json'
            ? new TextEncoder().encode(
                JSON.stringify({
                  ...(JSON.parse(new TextDecoder().decode(bytes)) as Record<
                    string,
                    unknown
                  >),
                  rootHash: '0'.repeat(64),
                }),
              )
            : bytes;
      }
      await Bun.write(
        bundlePath,
        new Bun.Archive(rewritten, { compress: 'gzip' }),
      );
      await expect(verifyRunBundle(bundlePath)).rejects.toThrow();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(exportRunBundle).not.toBeAny();
expectTypeOf(verifyRunBundle).not.toBeAny();
expectTypeOf(writeRunArchiveManifest).not.toBeAny();
