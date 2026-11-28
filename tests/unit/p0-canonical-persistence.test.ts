/** P0 canonical-state, persistence and invariant regression coverage. */
import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createId, nextSequenceNumber } from '../../src/farmbench/core/ids.ts';
import { assertNonNegativeInteger } from '../../src/farmbench/core/money.ts';
import {
  createRun,
  restoreRun,
  stateHash,
} from '../../src/farmbench/engine/facade.ts';
import {
  closePeriod,
  createLedgerState,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { sellSpotLot } from '../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { PersistedDataError } from '../../src/farmbench/persistence/persisted-json.ts';
import { openRunStore } from '../../src/farmbench/persistence/run-store.ts';
import { createSession } from '../../src/farmbench/runner/dispatcher.ts';
import {
  applyRunProvenanceToState,
  runProvenanceFromState,
} from '../../src/farmbench/runner/run-provenance.ts';

const catalog = await loadCatalogBundle();

function tempDir(label: string): string {
  return mkdtempSync(join(tmpdir(), `fp0-${label}-`));
}

const balancedEntry = [
  { accountId: 'cash', direction: 'debit' as const, amountCents: 100 },
  { accountId: 'crop_sales', direction: 'credit' as const, amountCents: 100 },
];

// @lat: [[unit-core#Core unit tests#canonical state invariants]]
describe('canonical state invariants', () => {
  test('state hash follows the immutable session copy', async () => {
    const run = await createRun({ seed: 'p0-hash-freshness' });
    const before = stateHash(run.state);
    const session = createSession(run);
    expect(stateHash(run.state)).toBe(before);
    expect(stateHash(session.run.state)).not.toBe(before);
  });

  test('provenance labels stay out of hashed farm state', async () => {
    const run = await createRun({ seed: 'p0-provenance-hash' });
    const before = stateHash(run.state);
    const stamped = applyRunProvenanceToState(
      run.state,
      runProvenanceFromState({
        ...run.state,
        runConfig: {
          rulesetId: 'standard',
          difficulty: 'standard',
          observability: 'noisy',
          perturbationProfile: 'renamed',
          profileIds: [],
        },
      }),
    );
    expect(stateHash(stamped)).toBe(before);
    expect(runProvenanceFromState(stamped)).toMatchObject({
      observabilityLevel: 'noisy',
      perturbationProfile: 'renamed',
    });
  });

  test('canonical standard with cellM 10 matches the default opening', async () => {
    const plain = await createRun({ seed: 'p0-standard-parity' });
    const explicit = await createRun({
      seed: 'p0-standard-parity',
      rulesetId: 'standard',
      spatial: { cellM: 10 },
    });
    expect(stateHash(explicit.state)).toBe(stateHash(plain.state));
  });

  test('catalog objects embedded in state are rejected at the facade boundary', async () => {
    const run = await createRun({ seed: 'p0-catalog-ref' });
    const foreign = catalog.parcels.parcels[0];
    expect(foreign).toBeDefined();
    const embedded = {
      ...run.state,
      notices: [...run.state.notices, foreign as never],
    };
    await expect(
      restoreRun({
        seed: run.seed,
        state: embedded,
        catalogHash: run.catalogHash,
        catalog,
      }),
    ).rejects.toThrow(/catalog object reference/);
  });

  test('sequence ids never reuse a culled entity number', () => {
    expect(nextSequenceNumber('herd', [{ id: 'H-001' }, { id: 'H-003' }])).toBe(
      4,
    );
    expect(nextSequenceNumber('machine', ['M-1', 'M-4'])).toBe(5);
    expect(String(createId('herd', 4))).toBe('H-004');
  });

  test('physical quantities reject negatives and fractions', () => {
    expect(() => assertNonNegativeInteger(-1)).toThrow(RangeError);
    expect(() => assertNonNegativeInteger(1.5)).toThrow(RangeError);
    expect(assertNonNegativeInteger(2)).toBe(2);
    const state = buildStartingState(catalog);
    const lot = state.inventory[0];
    expect(lot).toBeDefined();
    expect(() =>
      sellSpotLot(state, lot?.id ?? '', lot?.productId ?? '', 1.5, 100),
    ).toThrow(/non-negative safe integer/);
  });

  test('closed ledgers reject further postings', () => {
    const clock = { day: 1, phase: 'night' as const, ticks: 4 };
    let ledger = postLedgerEntry(
      createLedgerState(),
      clock,
      'p0',
      balancedEntry,
    );
    ledger = closePeriod(ledger, clock, 'p0 close');
    expect(ledger.closed).toBe(true);
    expect(() => postLedgerEntry(ledger, clock, 'late', balancedEntry)).toThrow(
      /closed/,
    );
  });
});

// @lat: [[unit-persistence#Persistence unit tests#P0 persistence invariants]]
describe('P0 persistence invariants', () => {
  test('retries dedup snapshots and timeline ids, and keep the final tick row', () => {
    const dir = tempDir('dedup');
    try {
      const store = openRunStore(join(dir, 'run.sqlite'));
      const state = buildStartingState(catalog);
      store.createRun(
        {
          runId: 'p0-dedup',
          seed: 'seed',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      const first = store.commitPhase(
        'p0-dedup',
        1,
        'reflection',
        5,
        { kind: 'reflection' },
        { ...state, clock: { ...state.clock, ticks: 5 } },
      );
      const retry = store.commitPhase(
        'p0-dedup',
        1,
        'reflection',
        5,
        { kind: 'reflection' },
        { ...state, clock: { ...state.clock, ticks: 5 } },
      );
      expect(retry?.snapshotId).toBe(first?.snapshotId);
      expect(
        store.listSnapshots('p0-dedup').filter((s) => s.tick === 5),
      ).toHaveLength(1);
      expect(store.listDayLogs('p0-dedup')).toHaveLength(1);
      const final = store.commitPhase(
        'p0-dedup',
        365,
        'night',
        1460,
        {},
        { ...state, clock: { ...state.clock, ticks: 1460 } },
      );
      expect(final?.snapshotId).toBeGreaterThan(0);
      expect(store.listSnapshots('p0-dedup').some((s) => s.tick === 1460)).toBe(
        true,
      );
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('tampered ledger rows fail their stored digest at read', () => {
    const dir = tempDir('row-hash');
    try {
      const dbPath = join(dir, 'run.sqlite');
      const store = openRunStore(dbPath);
      const state = {
        ...buildStartingState(catalog),
        ledger: postLedgerEntry(
          buildStartingState(catalog).ledger,
          { day: 1, phase: 'morning' as const, ticks: 0 },
          'p0 row hash',
          balancedEntry,
        ),
      };
      store.createRun(
        {
          runId: 'p0-row-hash',
          seed: 'seed',
          catalogHash: catalog.hash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      expect(store.readLedgerEvidence('p0-row-hash').length).toBeGreaterThan(0);
      const raw = new Database(dbPath);
      raw.exec(
        `UPDATE ledger SET payload_json = json_set(payload_json, '$.memo', 'tampered') WHERE run_id = 'p0-row-hash'`,
      );
      raw.close();
      try {
        store.readLedgerEvidence('p0-row-hash');
        throw new Error('expected a row hash failure');
      } catch (error) {
        expect(error).toBeInstanceOf(PersistedDataError);
        expect((error as PersistedDataError).code).toBe('ROW_HASH_MISMATCH');
      }
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
