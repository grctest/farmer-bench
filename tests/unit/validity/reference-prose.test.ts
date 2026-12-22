/**
 * RYH-02: the reference-year prose drift check reads the committed artifact's
 * profit tuple from `lat.md/validity-evidence.md` (the drift authority), not
 * from the README, which carries no profit figures.
 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import {
  parseReferenceArtifact,
  profitabilityFloorProblems,
  readReferenceArtifact,
  recordDrift,
  referenceYears,
} from '../../../scripts/reference-year-common.ts';

// @lat: [[unit-validity#Validity unit tests#release verifiers]]
const root = join(import.meta.dir, '../../..');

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
    expect(readFileSync(join(root, 'lat.md/validity-evidence.md'), 'utf8')).toContain(
      published,
    );
  });

  test('the artifact is schema-validated and seed metadata is unique', () => {
    const artifact = readReferenceArtifact();
    expect(artifact['kind']).toBe('reference-year-baseline');
    expect(() =>
      parseReferenceArtifact({ ...artifact, seeds: ['1', '1'] }),
    ).toThrow(/duplicate seeds/);
    const attempts = artifact['attempts'] as readonly unknown[];
    expect(() =>
      parseReferenceArtifact({ ...artifact, attempts: [attempts[0], attempts[0]] }),
    ).toThrow(/duplicate attempt seeds/);
    expect(() => parseReferenceArtifact({ ...artifact, days: 0 })).toThrow(
      /days/,
    );
    expect(() => parseReferenceArtifact('nope')).toThrow(
      /reference-year artifact/,
    );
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
    expect(artifact.attempts.every((attempt) => attempt.harvestedCropLots === 0))
      .toBe(true);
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
