/** Acceptance: calibrated mortality is advisory, reproduction authority is explicit, symbols resolve. */
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import {
  SPECIES_LIFECYCLE_BASELINES,
  survivorsAfterDays,
} from '../../src/farmbench/engine/calibrated-livestock.ts';
import {
  advanceReproduction,
  REPRODUCTION_CURVES,
} from '../../src/farmbench/engine/livestock-growth.ts';

// @lat: [[unit#Unit test suite#final-bio-animals]]
const root = new URL('../../', import.meta.url);
const animals = [
  'animals-01-layer-hen.md',
  'animals-02-broiler.md',
  'animals-03-beef-cow-calf.md',
  'animals-04-feedlot-cattle.md',
  'animals-05-sheep.md',
  'animals-06-swine.md',
  'animals-07-dairy-cow.md',
  'animals-08-guardian-dog.md',
  'animals-09-honey-bees.md',
  'animals-10-fish-pond.md',
] as const;

describe('final biofix: advisory mortality and reproduction authority', () => {
  test('survivorsAfterDays uses the calibrated baseline and is documented advisory', () => {
    const rate = SPECIES_LIFECYCLE_BASELINES['broiler'].dailyMortalityRate;
    expect(survivorsAfterDays('broiler', 1000, 63)).toBeCloseTo(
      1000 * (1 - rate) ** 63,
      9,
    );
    expect(survivorsAfterDays('broiler', 1000, 0)).toBe(1000);
    expect(() => survivorsAfterDays('broiler', -1, 1)).toThrow(RangeError);
    const lat = readFileSync(new URL('lat.md/livestock.md', root), 'utf8');
    expect(lat).toContain('is advisory only');
    expect(lat).toContain(
      'not the settlement authority inside `settleMortality`',
    );
  });

  test('advanceReproduction projects the sow curve but is not the live breeding path', () => {
    const curve = REPRODUCTION_CURVES['sow'];
    if (curve === undefined) throw new Error('missing sow curve');
    const immature = advanceReproduction({
      species: 'sow',
      stage: 'open',
      daysBred: 0,
      ageDays: curve.gestationDays - 1,
      conditionScore: 3,
    });
    expect(immature.conception).toBe(false);
    const bred = advanceReproduction({
      species: 'sow',
      stage: 'open',
      daysBred: 0,
      ageDays: curve.gestationDays,
      conditionScore: 3,
    });
    expect(bred.stage).toBe('bred');
    const farrow = advanceReproduction({
      species: 'sow',
      stage: 'bred',
      daysBred: curve.gestationDays - 1,
      ageDays: curve.gestationDays,
      conditionScore: 3,
    });
    expect(farrow.stage).toBe('lactating');
    expect(farrow.calvedHead).toBe(Math.max(1, Math.round(curve.litterSize)));
    const lat = readFileSync(new URL('lat.md/livestock.md', root), 'utf8');
    expect(lat).toContain('is an advisory one-step reproduction projection');
    expect(lat).toContain('the live breeding authority is');
    const swine = readFileSync(
      new URL('plan-prompt/animals-06-swine.md', root),
      'utf8',
    );
    expect(swine).toContain('has no live callers');
  });
});

describe('final biofix: animal prompt source symbols resolve', () => {
  test('every path#symbol reference in owned animal prompts exists', () => {
    const pattern =
      /(?:src\/)?farmbench\/(?:engine|tools|catalog|core|runner|state)\/[A-Za-z0-9_./-]+\.ts#[A-Za-z0-9_]+/g;
    const checked: string[] = [];
    for (const file of animals) {
      const text = readFileSync(new URL(`plan-prompt/${file}`, root), 'utf8');
      for (const match of text.matchAll(pattern)) {
        const reference = match[0];
        const [rawPath, symbol] = reference.split('#');
        if (rawPath === undefined || symbol === undefined) continue;
        const path = rawPath.startsWith('src/') ? rawPath : `src/${rawPath}`;
        expect(existsSync(new URL(path, root)), reference).toBe(true);
        const source = readFileSync(new URL(path, root), 'utf8');
        expect(
          new RegExp(`\\b${symbol}\\b`).test(source),
          `${reference} is missing its symbol`,
        ).toBe(true);
        checked.push(reference);
      }
    }
    expect(checked.length).toBeGreaterThan(30);
    expect(checked).toContain(
      'src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES',
    );
    expect(checked).toContain(
      'src/farmbench/engine/state/invariants.ts#assertApiaryContracts',
    );
  });
});
