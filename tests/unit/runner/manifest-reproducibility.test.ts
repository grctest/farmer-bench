/** WP-Q16 - one canonical hash authority and byte-reproducible run manifests. */
import { describe, expect, setSystemTime, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  canonicalHash,
  canonicalHashCached,
  canonicalStringify,
  canonicalStringifyCached,
  sha256HexUtf8,
} from '../../../src/farmbench/core/canonical.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun, snapshot } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  manifestTimestampFromClock,
  verifyRunManifest,
  writeRunManifest,
} from '../../../src/farmbench/persistence/run-manifest.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#manifest-reproducibility]]
const catalog = await loadCatalogBundle();

function manifestBytes(directory: string): string {
  return readFileSync(join(directory, 'manifest.json'), 'utf8');
}

describe('manifest reproducibility', () => {
  test('writing the same manifest twice yields identical bytes', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'manifest-repro-'));
    try {
      const state = buildStartingState(catalog);
      await writeRunManifest(directory, 'run-repro', state, catalog.hash);
      const first = manifestBytes(directory);
      await writeRunManifest(directory, 'run-repro', state, catalog.hash);
      expect(manifestBytes(directory)).toBe(first);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('createdAt ignores the wall clock', async () => {
    const first = mkdtempSync(join(tmpdir(), 'manifest-clock-a-'));
    const second = mkdtempSync(join(tmpdir(), 'manifest-clock-b-'));
    try {
      const state = buildStartingState(catalog);
      setSystemTime(new Date('2027-01-02T03:04:05.000Z'));
      await writeRunManifest(first, 'run-clock', state, catalog.hash);
      setSystemTime(new Date('2031-07-04T12:34:56.000Z'));
      await writeRunManifest(second, 'run-clock', state, catalog.hash);
      expect(manifestBytes(second)).toBe(manifestBytes(first));

      const manifest = JSON.parse(manifestBytes(first)) as {
        createdAt: string;
      };
      expect(manifest.createdAt).toBe(manifestTimestampFromClock(state));
    } finally {
      setSystemTime();
      rmSync(first, { recursive: true, force: true });
      rmSync(second, { recursive: true, force: true });
    }
  });

  test('the clock-derived timestamp tracks day, year and phase', () => {
    const state = buildStartingState(catalog);
    expect(manifestTimestampFromClock(state)).toBe('2026-03-01T06:00:00.000Z');
    expect(
      manifestTimestampFromClock({ ...state, clock: clockAtTick(3) }),
    ).toBe('2026-03-01T21:00:00.000Z');
    expect(
      manifestTimestampFromClock({ ...state, clock: clockAtTick(4) }),
    ).toBe('2026-03-02T06:00:00.000Z');
    expect(
      manifestTimestampFromClock({ ...state, clock: clockAtTick(1460) }),
    ).toBe('2027-03-01T06:00:00.000Z');
    expect(
      manifestTimestampFromClock({
        ...state,
        clock: { ...state.clock, yearIndex: 0, day: 306, phase: 'morning' },
      }),
    ).toBe('2026-12-31T06:00:00.000Z');
    expect(
      manifestTimestampFromClock({
        ...state,
        clock: { ...state.clock, yearIndex: 0, day: 307, phase: 'morning' },
      }),
    ).toBe('2027-01-01T06:00:00.000Z');
    expect(
      manifestTimestampFromClock({
        ...state,
        clock: { ...state.clock, yearIndex: 1, day: 365, phase: 'morning' },
      }),
    ).toBe('2028-02-28T06:00:00.000Z');
  });

  test('an invalid state is rejected for the invariant reason, not the hash', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'manifest-invalid-'));
    try {
      const state = buildStartingState(catalog);
      const invalid = {
        ...state,
        clock: { ...state.clock, ticks: state.clock.ticks + 1 },
      };
      // Write the manifest for the valid state, then verify it against the
      // invalid one: the stored hash matches nothing, but the invariant check
      // runs first and rejects the state on its own.
      await writeRunManifest(directory, 'run-invalid', state, catalog.hash);
      expect(
        await verifyRunManifest(
          directory,
          'run-invalid',
          invalid,
          catalog.hash,
        ),
      ).toBe(false);
      expect(() => assertStateInvariants(invalid)).toThrow(
        'state clock tick/day/phase dimensions disagree',
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('a tampered createdAt fails; legacy wall-clock needs an explicit allowance', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'manifest-legacy-'));
    try {
      const state = buildStartingState(catalog);
      await writeRunManifest(directory, 'run-legacy', state, catalog.hash);
      const manifest = JSON.parse(manifestBytes(directory)) as Record<
        string,
        unknown
      >;
      writeFileSync(
        join(directory, 'manifest.json'),
        JSON.stringify(
          { ...manifest, createdAt: '2025-11-20T13:45:12.345Z' },
          null,
          2,
        ),
      );
      expect(
        await verifyRunManifest(directory, 'run-legacy', state, catalog.hash),
      ).toBe(false);
      expect(
        await verifyRunManifest(directory, 'run-legacy', state, catalog.hash, {
          allowLegacyCreatedAt: true,
        }),
      ).toBe(true);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe('canonical hash authority', () => {
  test('cached and uncached canonical hashes are byte-identical', async () => {
    const run = await createRun({ seed: 'canonical-authority' });
    expect(canonicalStringifyCached(run.state)).toBe(
      canonicalStringify(run.state),
    );
    expect(canonicalHashCached(run.state)).toBe(canonicalHash(run.state));
  });

  test('the envelope state hash equals canonicalHash', async () => {
    const run = await createRun({ seed: 'envelope-authority' });
    const session = createSession(run);
    session.systems = [];
    session.expectedSystems = [];
    const result = await invokeTool(session, 'get_observation');
    expect(result.code).toBe('OK');
    expect(result.stateHash).toBe(canonicalHash(session.run.state));
    expect(snapshot(session.run).stateHash).toBe(
      canonicalHash(session.run.state),
    );
  });

  test('observation publishes the canonical family and its raw crosswalk', async () => {
    const run = await createRun({ seed: 'envelope-authority' });
    const session = createSession(run);
    session.systems = [];
    session.expectedSystems = [];
    const result = await invokeTool(session, 'get_observation');
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly stateHash?: string;
      readonly stateHashFamily?: string;
      readonly rawStateHash?: string;
    };
    expect(data.stateHashFamily).toBe('canonical');
    expect(data.stateHash).toBe(canonicalHash(session.run.state));
    expect(data.rawStateHash).toBe(
      sha256HexUtf8(canonicalStringify(session.run.state)),
    );
    expect(data.rawStateHash).not.toBe(data.stateHash);
  });
});
