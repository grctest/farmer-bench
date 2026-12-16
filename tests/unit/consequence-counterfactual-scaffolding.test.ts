/**
 * Non-runtime scaffolding for F-CE-04 / F-SF-05 (counterfactual/probe designs
 * needing authorization). These pure helpers live in
 * src/farmbench/engine/frost-pocket-math.ts, book no state, post no ledger
 * entries and import no providers — the probes themselves are NOT run here.
 * See docs/reference/consequence-counterfactual-probe-design.md for the
 * authorized-probe proposal.
 */
import { describe, expect, test } from 'bun:test';
import {
  frostPocketPayableDeltaCents,
  headRotPressureShare,
} from '../../src/farmbench/engine/frost-pocket-math.ts';

// @lat: [[unit#Unit test suite#consequence-counterfactual-scaffolding]]
describe('F-CE-04 frost-pocket delta scaffolding (pure, no providers)', () => {
  test('early advantage prices in integer cents', () => {
    // 0.3 share advantage × 195 bu/ac × 40 ac × 460¢/bu = 1,076,400¢.
    expect(
      frostPocketPayableDeltaCents({
        earlyRetainedShare: 0.9,
        lateRetainedShare: 0.6,
        yieldBuPerAcre: 195,
        acres: 40,
        priceCentsPerBu: 460,
      }),
    ).toBe(1076400);
  });

  test('no advantage (or forfeited escape) prices zero, never negative', () => {
    const flat = {
      earlyRetainedShare: 0.5,
      lateRetainedShare: 0.5,
      yieldBuPerAcre: 195,
      acres: 40,
      priceCentsPerBu: 460,
    };
    expect(frostPocketPayableDeltaCents(flat)).toBe(0);
    expect(
      frostPocketPayableDeltaCents({ ...flat, lateRetainedShare: 0.8 }),
    ).toBe(0);
  });

  test('shares clamp explicitly and inputs validate', () => {
    const base = {
      earlyRetainedShare: 1.4,
      lateRetainedShare: -0.2,
      yieldBuPerAcre: 195,
      acres: 40,
      priceCentsPerBu: 460,
    };
    // Clamped to 1 vs 0: full 195 × 40 × 460 = 3,588,000¢.
    expect(frostPocketPayableDeltaCents(base)).toBe(3588000);
    expect(() =>
      frostPocketPayableDeltaCents({ ...base, priceCentsPerBu: 460.5 }),
    ).toThrow(RangeError);
    expect(() =>
      frostPocketPayableDeltaCents({ ...base, yieldBuPerAcre: -1 }),
    ).toThrow(RangeError);
  });

  test('helper is pure: same input, same output, no state', () => {
    const input = {
      earlyRetainedShare: 0.8,
      lateRetainedShare: 0.7,
      yieldBuPerAcre: 195,
      acres: 40,
      priceCentsPerBu: 460,
    };
    expect(frostPocketPayableDeltaCents(input)).toBe(
      frostPocketPayableDeltaCents({ ...input }),
    );
  });
});

describe('F-SF-05 leaf-wetness head-rot gate scaffolding (pure)', () => {
  test('dry canopy reads zero pressure; threshold reads half; deep wet reads one', () => {
    expect(headRotPressureShare(0)).toBe(0);
    expect(headRotPressureShare(15)).toBeCloseTo(0.5, 12);
    expect(headRotPressureShare(30)).toBe(1);
    expect(headRotPressureShare(60)).toBe(1);
  });

  test('explicit profile threshold overrides the 15-hour default', () => {
    expect(headRotPressureShare(10, 20)).toBeCloseTo(0, 12);
    expect(headRotPressureShare(30, 20)).toBe(1);
    expect(() => headRotPressureShare(-1)).toThrow(RangeError);
    expect(() => headRotPressureShare(10, 0)).toThrow(RangeError);
  });
});
