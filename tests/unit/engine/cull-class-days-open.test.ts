/** WP-L01: cull class follows days open, not an open status or dam age alone. */
import { describe, expect, test } from 'bun:test';
import { cullClassForHerd } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import type { HerdState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#cull-class-days-open]]
function beefCow(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-COW',
    speciesId: 'beef_cow_calf',
    head: 1,
    valueCents: 200_000,
    healthPct: 100,
    conditionScore: 3,
    avgWeightKg: 550,
    daysSinceBirth: 1_000,
    ...overrides,
  };
}

function sow(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-SOW',
    speciesId: 'swine',
    head: 1,
    valueCents: 60_000,
    healthPct: 100,
    conditionScore: 3,
    avgWeightKg: 180,
    daysSinceBirth: 500,
    ...overrides,
  };
}

describe('cull class from days open', () => {
  test('a 10-day post-calving open cow stays prime', () => {
    const assessment = cullClassForHerd(
      beefCow({
        daysOpen: 10,
        breeding: { status: 'open', daysBred: 0, species: 'cow' },
      }),
    );
    expect(assessment.cullClass).toBe('prime');
    expect(assessment.monthsLate).toBe(0);
  });

  test('a 100-day open cow is open_cow', () => {
    const assessment = cullClassForHerd(
      beefCow({
        daysOpen: 100,
        breeding: { status: 'open', daysBred: 0, species: 'cow' },
      }),
    );
    expect(assessment.cullClass).toBe('open_cow');
  });

  test('the 90-day open threshold is exclusive', () => {
    const at = (daysOpen: number) =>
      cullClassForHerd(
        beefCow({
          daysOpen,
          breeding: { status: 'open', daysBred: 0, species: 'cow' },
        }),
      ).cullClass;
    expect(at(90)).toBe('prime');
    expect(at(91)).toBe('open_cow');
  });

  test('a low-condition cow still classes as a cull', () => {
    expect(cullClassForHerd(beefCow({ conditionScore: 2 })).cullClass).toBe(
      'open_cow',
    );
  });

  test('a stale days-open reading on a bred cow does not cull her', () => {
    const assessment = cullClassForHerd(
      beefCow({
        daysOpen: 150,
        breeding: { status: 'bred', daysBred: 30, species: 'cow' },
      }),
    );
    expect(assessment.cullClass).toBe('prime');
  });
});

describe('swine cull class from days open', () => {
  test('a just-farrowed sow is not aged', () => {
    const assessment = cullClassForHerd(
      sow({
        daysOpen: 5,
        breeding: { status: 'open', daysBred: 0, species: 'sow' },
      }),
    );
    expect(assessment.cullClass).toBe('prime');
    expect(assessment.monthsLate).toBe(0);
  });

  test('a long-open sow past the replacement floor is aged_sow', () => {
    const assessment = cullClassForHerd(
      sow({
        daysOpen: 150,
        breeding: { status: 'open', daysBred: 0, species: 'sow' },
      }),
    );
    expect(assessment.cullClass).toBe('aged_sow');
    expect(assessment.monthsLate).toBeGreaterThan(0);
  });
});
