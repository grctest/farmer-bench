/** Coverage contract: per-id states, margins bound to coverage, and declared wiring. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildCoverageContract,
  COVERAGE_WIRING,
  type CoverageWiringEntry,
} from '../../../src/farmbench/validity/coverage-contract.ts';
import {
  assertExploitBotContractPinned,
  assertMetamorphicContractPinned,
  COVERAGE_CONTRACT_FINGERPRINT,
  coverageContractFingerprint,
  PINNED_EXPLOIT_BOT_IDS,
  PINNED_REQUIRED_METAMORPHIC_IDS,
} from '../../../src/farmbench/validity/coverage-pin.ts';
import { EXPLOIT_BOT_IDS } from '../../../src/farmbench/validity/exploits.ts';
import { REQUIRED_METAMORPHIC_IDS } from '../../../src/farmbench/validity/metamorphic.ts';

// @lat: [[unit-validity#Validity unit tests#coverage-contract]]
const ROOT = join(import.meta.dir, '..', '..', '..');

function source(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), 'utf8');
}

function entryFor(path: CoverageWiringEntry['path']): CoverageWiringEntry {
  const entry = COVERAGE_WIRING.find((candidate) => candidate.path === path);
  if (entry === undefined) throw new Error(`no wiring entry for ${path}`);
  return entry;
}

describe('coverage contract', () => {
  test('lists every required id once with its state from the live suites', () => {
    const contract = buildCoverageContract();
    expect(contract.exploitBots.rows.map((row) => row.id)).toEqual([
      ...EXPLOIT_BOT_IDS,
    ]);
    expect(contract.metamorphic.rows.map((row) => row.id)).toEqual([
      ...REQUIRED_METAMORPHIC_IDS,
    ]);
    expect(contract.complete).toBe(true);
    for (const summary of [contract.exploitBots, contract.metamorphic]) {
      expect(summary.ran).toBe(true);
      expect(summary.present).toBe(summary.required);
      expect(summary.missing).toEqual([]);
      expect(summary.duplicates).toEqual([]);
      expect(summary.rows.every((row) => row.state === 'covered')).toBe(true);
    }
    for (const margin of contract.margins) {
      expect(margin.state).toBe('held');
      expect(margin.coverageComplete).toBe(true);
      expect(margin.readableAsPass).toBe(true);
      expect(margin.detail).toContain('coverage complete');
    }
  });

  test('a missing id is named and an uncovered margin never reads as a pass', () => {
    const [removed, ...rest] = EXPLOIT_BOT_IDS;
    const contract = buildCoverageContract({
      exploitBotIds: rest,
      metamorphicIds: REQUIRED_METAMORPHIC_IDS,
      exploitMargin: { held: true, failures: 0 },
      metamorphicMargin: { held: true, failures: 0 },
    });
    expect(contract.complete).toBe(false);
    const row = contract.exploitBots.rows.find((entry) => entry.id === removed);
    expect(row?.state).toBe('missing');
    expect(row?.present).toBe(0);
    expect(contract.exploitBots.missing).toEqual([removed]);
    const margin = contract.margins[0];
    expect(margin?.state).toBe('held');
    expect(margin?.coverageComplete).toBe(false);
    expect(margin?.readableAsPass).toBe(false);
    expect(margin?.detail).toContain('coverage incomplete');
  });

  test('a duplicated id keeps its raw count and its own state', () => {
    const [first] = REQUIRED_METAMORPHIC_IDS;
    const contract = buildCoverageContract({
      exploitBotIds: EXPLOIT_BOT_IDS,
      metamorphicIds: [...REQUIRED_METAMORPHIC_IDS, first],
      exploitMargin: { held: true, failures: 0 },
      metamorphicMargin: { held: false, failures: 1 },
    });
    const row = contract.metamorphic.rows.find((entry) => entry.id === first);
    expect(row?.present).toBe(2);
    expect(row?.state).toBe('duplicated');
    expect(contract.metamorphic.duplicates).toEqual([first]);
    expect(contract.metamorphic.missing).toEqual([]);
    expect(contract.metamorphic.present).toBe(REQUIRED_METAMORPHIC_IDS.length);
    expect(contract.margins[1]?.state).toBe('breached');
    expect(contract.margins[1]?.readableAsPass).toBe(false);
  });

  test('a suite that did not run shows not-run rows, never zero missing', () => {
    const contract = buildCoverageContract({
      exploitBotIds: null,
      metamorphicIds: null,
      exploitMargin: null,
      metamorphicMargin: null,
    });
    expect(contract.complete).toBe(false);
    expect(contract.exploitBots.ran).toBe(false);
    expect(contract.exploitBots.missing).toEqual([]);
    expect(
      contract.exploitBots.rows.every((row) => row.state === 'not-run'),
    ).toBe(true);
    for (const margin of contract.margins) {
      expect(margin.state).toBe('not-run');
      expect(margin.failures).toBeNull();
      expect(margin.readableAsPass).toBe(false);
      expect(margin.detail.startsWith('not run')).toBe(true);
    }
  });

  test('the wiring matrix matches the source of each release path', () => {
    expect(COVERAGE_WIRING.map((entry) => entry.path)).toEqual([
      'default',
      'collect',
      'nightly',
      'self-check',
    ]);
    for (const entry of COVERAGE_WIRING) {
      const text = source(entry.file);
      expect(text).toContain(entry.entryPoint);
      if (entry.assertsCoverage) {
        // Every path asserts the executed coverage variants, not enumeration
        // only, so a present-but-failing bot or relation cannot pass preflight.
        expect(text).toContain('assertExecutedMetamorphicCoverage()');
        expect(text).toMatch(
          /assertExploitBotCoverage\(\s*\{\s*requireExecuted:\s*true\s*\}\s*\)/,
        );
      }
      if (entry.reachesReleaseReport) {
        expect(text).toMatch(/coverageContract|coveragePass/);
      }
    }
    const nightly = entryFor('nightly');
    expect(nightly.reachesReleaseReport).toBe(false);
    const collection = source('scripts/validity-gates.ts');
    const release = source('scripts/release.ts');
    expect(collection).toContain('coveragePass: coverageContract.complete');
    expect(release).toContain('coverageContract');
    expect(release).toContain("'--collect'");
  });

  test('the coverage contract is pinned and refuses to shrink', () => {
    expect(PINNED_EXPLOIT_BOT_IDS).toEqual(EXPLOIT_BOT_IDS);
    expect(PINNED_REQUIRED_METAMORPHIC_IDS).toEqual(REQUIRED_METAMORPHIC_IDS);
    expect(
      coverageContractFingerprint({
        exploitBots: EXPLOIT_BOT_IDS,
        metamorphicRelations: REQUIRED_METAMORPHIC_IDS,
      }),
    ).toBe(COVERAGE_CONTRACT_FINGERPRINT);
    expect(() => assertExploitBotContractPinned(EXPLOIT_BOT_IDS)).not.toThrow();
    expect(() =>
      assertMetamorphicContractPinned(REQUIRED_METAMORPHIC_IDS),
    ).not.toThrow();
    expect(() =>
      assertExploitBotContractPinned(EXPLOIT_BOT_IDS.slice(0, -1)),
    ).toThrow(/drifted from committed pin/);
    expect(() =>
      assertMetamorphicContractPinned(REQUIRED_METAMORPHIC_IDS.slice(0, -1)),
    ).toThrow(/drifted from committed pin/);
  });

  test('wiringComplete treats the static-only nightly path as non-release', () => {
    const contract = buildCoverageContract();
    expect(contract.complete).toBe(true);
    expect(contract.wiringComplete).toBe(true);
  });
});
