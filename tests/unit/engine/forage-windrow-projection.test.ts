/** Forage windrow projection: bale window, rain risk and band verdict. */
import { describe, expect, test } from 'bun:test';
import {
  type ForageFieldRecord,
  projectForageWindrows,
} from '../../../src/farmbench/engine/forage.ts';

// @lat: [[unit-engine#Engine unit tests#forage-windrow-projection]]
const windrow: ForageFieldRecord = {
  fieldId: 'F-001',
  cropId: 'alfalfa',
  cutYearIndex: 0,
  cutDay: 10,
  cutAcres: 20,
  moisturePct: 40,
  qualityPct: 90,
  rainHits: 0,
  status: 'curing',
};

const dryDay = {
  tMaxC: 30,
  tMinC: 15,
  relativeHumidityPct: 40,
  precipMm: 0,
};
const wetDay = { ...dryDay, precipMm: 8 };
const dryHorizon = Array.from({ length: 7 }, () => dryDay);

describe('forage windrow projection', () => {
  test('projects the bale window from the shared curing step', () => {
    const [row] = projectForageWindrows([windrow], dryHorizon, 15);
    expect(row?.fieldId).toBe('F-001');
    expect(row?.daysCuring).toBe(5);
    expect(row?.safeMoistureMinPct).toBe(15);
    expect(row?.safeMoistureMaxPct).toBe(18);
    expect(row?.horizonDays).toBe(7);
    expect(row?.rainRiskDays).toBe(0);
    expect(row?.daysToBaleWindow).not.toBeNull();
    expect(row?.daysToBaleWindow ?? 99).toBeLessThanOrEqual(7);
    expect(row?.moistureBandReason).toContain('above');
  });

  test('rain in the forecast raises rain risk and delays the window', () => {
    const dry = projectForageWindrows([windrow], dryHorizon, 15)[0];
    const wet = projectForageWindrows(
      [windrow],
      [wetDay, ...dryHorizon.slice(1)],
      15,
    )[0];
    expect(wet?.rainRiskDays).toBe(1);
    expect(wet?.rainHits).toBe(0);
    expect(wet?.daysToBaleWindow ?? 99).toBeGreaterThanOrEqual(
      dry?.daysToBaleWindow ?? 0,
    );
  });

  test('ready reports zero days and a stuck wet windrow reports no window', () => {
    const [ready] = projectForageWindrows(
      [{ ...windrow, status: 'ready', moisturePct: 17 }],
      [],
      15,
    );
    expect(ready?.daysToBaleWindow).toBe(0);
    expect(ready?.cureAdvice).toContain('ready to bale');
    const [stuck] = projectForageWindrows(
      [{ ...windrow, moisturePct: 88 }],
      [wetDay],
      15,
    );
    expect(stuck?.daysToBaleWindow).toBeNull();
  });
});
