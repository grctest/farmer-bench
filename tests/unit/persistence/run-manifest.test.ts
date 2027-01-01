/** Run manifest. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  verifyRunManifest,
  writeRunManifest,
} from '../../../src/farmbench/persistence/run-manifest.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-persistence#Persistence unit tests#run manifest]]
describe('run manifest', () => {
  test('verifies an untampered run and fails on tampering', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'manifest-'));
    try {
      const state = buildStartingState(catalog);
      await writeRunManifest(dir, 'run-1', state, catalog.hash);
      expect(await verifyRunManifest(dir, 'run-1', state, catalog.hash)).toBe(
        true,
      );
      expect(
        await verifyRunManifest(dir, 'other-run', state, catalog.hash),
      ).toBe(false);

      const tampered = {
        ...state,
        finance: { ...state.finance, cashCents: 0 },
      };
      expect(
        await verifyRunManifest(dir, 'run-1', tampered, catalog.hash),
      ).toBe(false);

      expect(await verifyRunManifest(dir, 'run-1', state, 'wrong-hash')).toBe(
        false,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('records the multi-year horizon when the driver supplies it', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'manifest-'));
    try {
      const state = buildStartingState(catalog);
      await writeRunManifest(dir, 'run-2y', state, catalog.hash, {
        horizonDays: 730,
      });
      const manifest = JSON.parse(
        readFileSync(join(dir, 'manifest.json'), 'utf8'),
      ) as { horizonDays?: number };
      expect(manifest.horizonDays).toBe(730);
      expect(await verifyRunManifest(dir, 'run-2y', state, catalog.hash)).toBe(
        true,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('rejects a tampered createdAt timestamp', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'manifest-'));
    try {
      const state = buildStartingState(catalog);
      await writeRunManifest(dir, 'run-1', state, catalog.hash);
      const manifest = JSON.parse(
        readFileSync(join(dir, 'manifest.json'), 'utf8'),
      ) as Record<string, unknown>;
      writeFileSync(
        join(dir, 'manifest.json'),
        JSON.stringify({ ...manifest, createdAt: '1999-01-01T00:00:00.000Z' }),
      );
      expect(await verifyRunManifest(dir, 'run-1', state, catalog.hash)).toBe(
        false,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('an invariant-failing state is a failed verdict, not a throw', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'manifest-'));
    try {
      const state = buildStartingState(catalog);
      await writeRunManifest(dir, 'run-1', state, catalog.hash);
      // Every error class from the invariant validator is a verdict, so a
      // corrupt state must read as a failed verification instead of escaping.
      const corrupt = { ...state, schemaVersion: 2 } as unknown as typeof state;
      expect(await verifyRunManifest(dir, 'run-1', corrupt, catalog.hash)).toBe(
        false,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('rejects a tampered observability label without a provenance seam', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'manifest-'));
    try {
      const state = buildStartingState(catalog);
      await writeRunManifest(dir, 'run-1', state, catalog.hash);
      const manifest = JSON.parse(
        readFileSync(join(dir, 'manifest.json'), 'utf8'),
      ) as Record<string, unknown>;
      writeFileSync(
        join(dir, 'manifest.json'),
        JSON.stringify({ ...manifest, observabilityLevel: 'noisy' }),
      );
      expect(await verifyRunManifest(dir, 'run-1', state, catalog.hash)).toBe(
        false,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('records and verifies run-config fidelity and stance fields', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'manifest-'));
    try {
      const state = {
        ...buildStartingState(catalog),
        runConfig: {
          rulesetId: 'realism_v1' as const,
          spatial: { cellM: 5 as const, zonesEnabled: true, gridEnabled: true },
          livestock: { detail: 'cohort' as const },
        },
      };
      await writeRunManifest(dir, 'run-1', state, catalog.hash, {
        stance: 'helper',
        inspectionProbability: 0.25,
      });
      expect(
        await verifyRunManifest(dir, 'run-1', state, catalog.hash, {
          stance: 'helper',
          inspectionProbability: 0.25,
        }),
      ).toBe(true);
      expect(
        await verifyRunManifest(dir, 'run-1', state, catalog.hash, {
          stance: 'shrewd',
        }),
      ).toBe(false);

      const manifest = JSON.parse(
        readFileSync(join(dir, 'manifest.json'), 'utf8'),
      ) as Record<string, unknown>;
      expect(manifest).toMatchObject({
        spatialCellM: 5,
        spatialZonesEnabled: true,
        spatialGridEnabled: true,
        livestockDetail: 'cohort',
        stance: 'helper',
        inspectionProbability: 0.25,
      });
      writeFileSync(
        join(dir, 'manifest.json'),
        JSON.stringify({ ...manifest, spatialCellM: 10 }),
      );
      expect(await verifyRunManifest(dir, 'run-1', state, catalog.hash)).toBe(
        false,
      );
      writeFileSync(
        join(dir, 'manifest.json'),
        JSON.stringify({ ...manifest, spatialGridEnabled: false }),
      );
      expect(await verifyRunManifest(dir, 'run-1', state, catalog.hash)).toBe(
        false,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(verifyRunManifest).not.toBeAny();
expectTypeOf(writeRunManifest).not.toBeAny();
