/**
 * RYH-02: the reference-year prose drift check reads the committed artifact's
 * profit tuple from `lat.md/validity-evidence.md` (the drift authority), not
 * from the README, which carries no profit figures.
 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  gridEvidenceSummary,
  parseReferenceArtifact,
  profitabilityFloorProblems,
  readReferenceArtifact,
  recordDrift,
  referenceArtifactMetadataProblems,
  referenceYears,
} from '../../../scripts/reference-year-common.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import { resolveRunConfig } from '../../../src/farmbench/engine/run-config.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-validity#Validity unit tests#release verifiers]]
const root = join(import.meta.dir, '../../..');
const catalog = await loadCatalogBundle();

describe('reference-year prose authority', () => {
  test('the committed profit tuple matches lat.md exactly', () => {
    const artifact = JSON.parse(
      readFileSync(
        join(root, 'docs/reference/scripted-year-baseline.json'),
        'utf8',
      ),
    ) as { attempts: readonly { profitCents: number }[] };
    const profitText = (cents: number): string =>
      `${cents < 0 ? '\u2212' : '+'}${Math.abs(cents).toLocaleString('en-US')}`;
    const published = `${artifact.attempts
      .map((attempt) => profitText(attempt.profitCents))
      .join(' / ')} cents profit`;
    expect(
      readFileSync(join(root, 'lat.md/validity-evidence.md'), 'utf8'),
    ).toContain(published);
  });

  test('the artifact is schema-validated and seed metadata is unique', () => {
    const artifact = readReferenceArtifact();
    expect(artifact['kind']).toBe('reference-year-baseline');
    expect(() =>
      parseReferenceArtifact({ ...artifact, seeds: ['1', '1'] }),
    ).toThrow(/duplicate seeds/);
    const attempts = artifact['attempts'] as readonly unknown[];
    expect(() =>
      parseReferenceArtifact({
        ...artifact,
        attempts: [attempts[0], attempts[0]],
      }),
    ).toThrow(/duplicate attempt seeds/);
    expect(() => parseReferenceArtifact({ ...artifact, days: 0 })).toThrow(
      /days/,
    );
    expect(() => parseReferenceArtifact('nope')).toThrow(
      /reference-year artifact/,
    );
  });

  test('grid evidence summary compacts the settled 1 m grid seam', () => {
    const state = {
      fields: [{ id: 'F-001', gridRef: { cellM: 1 } }],
      notices: [],
      gridQuality: {
        fields: {
          'F-001': {
            checksum: 'abc123',
            qDay: 0.8,
            qDayByZone: { 'Z-01': 0.75, 'Z-02': 0.85 },
            seasonQDay: 0.79,
            yearIndex: 0,
            day: 10,
          },
        },
      },
    } as unknown as FarmState;
    const summary = gridEvidenceSummary(state);
    expect(summary?.fields['F-001']).toEqual({
      checksum: 'abc123',
      cellM: 1,
      qDay: 0.8,
      qDayByZone: { 'Z-01': 0.75, 'Z-02': 0.85 },
      seasonQDay: 0.79,
      lodDegraded: false,
      lodWarning: null,
      strips: null,
    });
    expect(gridEvidenceSummary(undefined)).toBeUndefined();
    expect(
      gridEvidenceSummary({
        fields: [],
        notices: [],
        gridQuality: { fields: {} },
      } as unknown as FarmState),
    ).toBeUndefined();
  });

  test('the committed horizon harvests no crop lots (disclosed, not a guarantee)', () => {
    const artifact = JSON.parse(
      readFileSync(
        join(root, 'docs/reference/scripted-year-baseline.json'),
        'utf8',
      ),
    ) as { attempts: readonly { harvestedCropLots: number }[] };
    // If a future horizon actually harvests, update lat.md's disclosure and
    // this pin together so the count becomes a real drift check.
    expect(
      artifact.attempts.every((attempt) => attempt.harvestedCropLots === 0),
    ).toBe(true);
  });

  test('committed mechanic scenarios reconcile and sit inside their bands', () => {
    const artifact = JSON.parse(
      readFileSync(
        join(root, 'docs/reference/scripted-year-baseline.json'),
        'utf8',
      ),
    ) as {
      mechanicScenarios: readonly {
        scenario: string;
        openingNavCents: number;
        terminalNavCents: number;
        profitCents: number;
      }[];
      mechanicBands: readonly {
        scenario: string;
        minTerminalNavRatio: number;
        maxTerminalNavRatio: number;
      }[];
    };
    expect(artifact.mechanicScenarios.length).toBeGreaterThan(0);
    for (const row of artifact.mechanicScenarios) {
      const band = artifact.mechanicBands.find(
        (entry) => entry.scenario === row.scenario,
      );
      expect(band, row.scenario).toBeDefined();
      if (band === undefined) continue;
      const ratio = row.terminalNavCents / row.openingNavCents;
      expect(ratio, row.scenario).toBeGreaterThanOrEqual(
        band.minTerminalNavRatio,
      );
      expect(ratio, row.scenario).toBeLessThanOrEqual(band.maxTerminalNavRatio);
      expect(row.profitCents, row.scenario).toBe(
        row.terminalNavCents - row.openingNavCents,
      );
    }
  });

  test('the profitability floor fails both mismatched claims', () => {
    const floor = 1;
    expect(
      profitabilityFloorProblems(
        [{ seed: '1', profitCents: 0, profitable: true }],
        floor,
      )[0],
    ).toContain('claims profitable');
    expect(
      profitabilityFloorProblems(
        [{ seed: '2', profitCents: 5, profitable: false }],
        floor,
      )[0],
    ).toContain('underreports profitability');
    expect(
      profitabilityFloorProblems(
        [
          { seed: '3', profitCents: 5, profitable: true },
          { seed: '4', profitCents: -10, profitable: false },
        ],
        floor,
      ),
    ).toEqual([]);
  });

  test('the reference horizon comes from the live authority', async () => {
    expect(await referenceYears()).toBe(1);
    // The artifact's declared horizon is checked against the live value, not
    // fed back in as the run horizon.
    expect(readReferenceArtifact()['years']).toBe(await referenceYears());
  });

  test('--explain drift rows cover scenario and lens fields', () => {
    const committed = {
      finalHash: 'a',
      profitCents: 1,
      deltaCents: 5,
      seed: '1',
    };
    const fresh = { finalHash: 'b', profitCents: 1, deltaCents: 7, seed: '1' };
    expect(
      recordDrift('mechanicScenarios[pulse]', committed, fresh, [
        'finalHash',
        'profitCents',
      ]),
    ).toEqual([
      {
        field: 'mechanicScenarios[pulse].finalHash',
        committed: 'a',
        recomputed: 'b',
      },
    ]);
    expect(
      recordDrift('lensCounterfactuals[x]', committed, fresh, [
        'deltaCents',
        'seed',
      ]),
    ).toEqual([
      {
        field: 'lensCounterfactuals[x].deltaCents',
        committed: 5,
        recomputed: 7,
      },
    ]);
  });

  test('a sealed artifact fails when tampered and passes when intact', () => {
    const artifact = readReferenceArtifact();
    // The committed artifact predates the seal (it needs a year-long run to
    // regenerate), so an absent seal is accepted.
    expect('artifactHash' in artifact).toBe(false);
    const sealed = { ...artifact, artifactHash: canonicalHash(artifact) };
    expect(() => parseReferenceArtifact(sealed)).not.toThrow();
    expect(() =>
      parseReferenceArtifact({
        ...sealed,
        days: (artifact['days'] as number) + 1,
      }),
    ).toThrow(/seal does not match/);
  });
});

describe('reference-year artifact header drift', () => {
  const shipped = resolveRunConfig(catalog, {});
  const current = {
    ruleset: shipped.rulesetId,
    difficulty: shipped.difficulty,
  };

  test('a sealed artifact matching the shipped config reports no problems', () => {
    const artifact = readReferenceArtifact();
    const header = {
      ...artifact,
      ruleset: current.ruleset,
      difficulty: current.difficulty,
    };
    expect(
      referenceArtifactMetadataProblems(
        { ...header, artifactHash: canonicalHash(header) },
        current,
      ),
    ).toEqual([]);
  });

  test('a tampered sealed artifact fails closed on the seal', () => {
    const artifact = readReferenceArtifact();
    const header = {
      ...artifact,
      ruleset: current.ruleset,
      difficulty: current.difficulty,
    };
    const sealed = { ...header, artifactHash: canonicalHash(header) };
    expect(
      referenceArtifactMetadataProblems({ ...sealed, years: 2 }, current),
    ).toContain('artifact seal does not match its content');
  });

  test('the committed artifact fails closed as unsealed and ruleset-stale', () => {
    const problems = referenceArtifactMetadataProblems(
      readReferenceArtifact(),
      current,
    );
    expect(problems).toContain(
      'artifact is unsealed (no artifactHash); regenerate with `bun run reference:year`',
    );
    expect(problems).toContain(
      `artifact ruleset standard != current ${current.ruleset}`,
    );
    expect(problems).toContain(
      `artifact difficulty undefined != current ${current.difficulty}`,
    );
  });
});
