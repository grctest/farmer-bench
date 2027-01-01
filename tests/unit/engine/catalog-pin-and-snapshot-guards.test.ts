import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  catalogHashDriftProblem,
  parseReferenceArtifact,
  readReferenceArtifact,
} from '../../../scripts/reference-year-common.ts';
import type { GrainHandlingCatalog } from '../../../src/farmbench/catalog/grain-handling.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  classifyToolError,
  isCatalogPinMismatchError,
  isKnownToolCode,
} from '../../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();

function withCornLot(state: FarmState, lot: InventoryLotState): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

function cornGrainLot(): InventoryLotState {
  return {
    id: 'L-CATALOG-SEAM',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 1_000_000,
    grade: 'US No. 1',
    moisturePct: 14,
    wetHoldingHours: 30,
    wetHoldingLimitHours: 48,
  };
}

describe('F-4: invariants resolve grain handling from the pinned catalog', () => {
  const state = withCornLot(buildStartingState(catalog), cornGrainLot());

  test('the static fallback still rejects the dry lot with a live wet clock', () => {
    expect(() => assertStateInvariants(state)).toThrow(/wet-holding clock/);
  });

  test('a pinned grain-handling context replaces the static lookup', () => {
    const relaxed = structuredClone(
      catalog.grainHandling,
    ) as GrainHandlingCatalog;
    for (const profile of relaxed.profiles) {
      if (
        profile.crop_id === 'corn' &&
        profile.safe_storage_moisture_pct !== null
      ) {
        profile.safe_storage_moisture_pct = { min: 5, max: 10 };
      }
    }
    // 14% moisture is above the pinned 10% ceiling, so the clock is legitimate.
    expect(() =>
      assertStateInvariants(state, { grainHandling: relaxed }),
    ).not.toThrow();
    const strict = structuredClone(
      catalog.grainHandling,
    ) as GrainHandlingCatalog;
    for (const profile of strict.profiles) {
      if (
        profile.crop_id === 'corn' &&
        profile.safe_storage_moisture_pct !== null
      ) {
        profile.safe_storage_moisture_pct = { min: 10, max: 20 };
      }
    }
    expect(() =>
      assertStateInvariants(state, { grainHandling: strict }),
    ).toThrow(/wet-holding clock/);
  });
});

describe('F-3: writeSnapshotImpl guards embedded catalog references', () => {
  test('a catalog object supplied to a snapshot write is rejected', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'snapshot-guard-'));
    const store = openRunStore(join(directory, 'run.sqlite'));
    try {
      const clean = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'snapshot-guard',
          seed: 'snapshot-guard',
          catalogHash: catalog.hash,
          createdAt: '2026-12-31T00:00:00.000Z',
          status: 'running',
        },
        clean,
        catalog,
      );
      store.writeSnapshot('snapshot-guard', clean, undefined, catalog);
      const contaminated = {
        ...clean,
        embeddedCatalogRow: catalog.crops.crops[0],
      } as FarmState;
      expect(() =>
        store.writeSnapshot('snapshot-guard', contaminated, undefined, catalog),
      ).toThrow(/catalog object reference/);
    } finally {
      store.close();
      await rm(directory, { recursive: true, force: true });
    }
  });
});

describe('F-5: catalog pin mismatch gets a structured tool code', () => {
  test('restore and resume TypeErrors classify as CATALOG_PIN_MISMATCH', () => {
    const restoreError = new TypeError(
      'run snapshot catalog hash does not match loaded catalog',
    );
    const resumeError = new TypeError(
      'run catalog hash abc does not match loaded catalog def: replay/resume requires the catalog the run was created with',
    );
    for (const error of [restoreError, resumeError]) {
      expect(isCatalogPinMismatchError(error)).toBe(true);
      expect(classifyToolError(error)).toEqual({
        code: 'CATALOG_PIN_MISMATCH',
        message: error.message,
        harness: false,
      });
    }
    expect(isKnownToolCode('CATALOG_PIN_MISMATCH')).toBe(true);
    // Unrelated TypeErrors remain harness faults.
    expect(classifyToolError(new TypeError('bad type')).code).toBe(
      'HARNESS_ERROR',
    );
  });
});

describe('F-1: the year artifact binds a catalog hash when present', () => {
  test('absent hashes are accepted for the legacy artifact', () => {
    expect(catalogHashDriftProblem(undefined, 'a'.repeat(64))).toBeNull();
  });

  test('matching hashes pass and mismatched or malformed hashes drift', () => {
    const hash = catalog.hash;
    expect(catalogHashDriftProblem(hash, hash)).toBeNull();
    expect(catalogHashDriftProblem('b'.repeat(64), hash)).toContain(
      'reference drift: catalog hash',
    );
    expect(catalogHashDriftProblem(123, hash)).toBe(
      'artifact catalogHash is malformed',
    );
  });

  test('the artifact schema accepts a 64-character catalogHash', () => {
    const artifact = readReferenceArtifact();
    expect(() =>
      parseReferenceArtifact({ ...artifact, catalogHash: 'a'.repeat(64) }),
    ).not.toThrow();
    expect(() =>
      parseReferenceArtifact({ ...artifact, catalogHash: 'a'.repeat(63) }),
    ).toThrow();
  });
});
