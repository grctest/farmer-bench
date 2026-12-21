/** Upkeep and calibration: overhead reserve, machine calibration and parts. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  balerCalibrationLossPct,
  CALIBRATION_INTERVAL_DAYS,
  CALIBRATION_KINDS,
  CALIBRATION_WORKER_HOURS,
  calibrationDue,
  gpsOverlapReductionPct,
  mulcherCalibrationLossPct,
  partsLeadDays,
  seedRateErrorPct,
  sprayerAppliedRateErrorPct,
  unevenEmergencePenaltyPct,
  winterisationDue,
} from '../../../src/farmbench/engine/calibration.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assetDebtHaircutPct,
  completeUpkeepItem,
  deferralTradeoff,
  deferredDebtPoints,
  deferUpkeepItem,
  dueWindowOpen,
  fieldHoursAvailable,
  neglectUpliftPct,
  overheadReserveHours,
  reserveAccountingOk,
  UPKEEP_CATEGORIES,
  upkeepDebtByCategory,
  upkeepDebtLevel,
  upkeepDebtLevels,
  upkeepReserve,
} from '../../../src/farmbench/engine/upkeep.ts';

const DEFERRED_DUE = {
  id: 'UP-1',
  kind: 'grease_points',
  category: 'machinery' as const,
  hours: 2,
  materialsCostCents: 100,
  debtPoints: 1,
  consequenceIfDeferred: 'breakdown',
  dueStartDay: 1,
  dueEndDay: 30,
  status: 'due' as const,
};

const DEFERRED_DEF = {
  ...DEFERRED_DUE,
  status: 'deferred' as const,
  deferredFromDay: 6,
};

// @lat: [[unit-engine#Engine unit tests#upkeep ledger and overhead reserve]]
describe('upkeep ledger and overhead reserve', () => {
  test('the overhead reserve is deducted before field hours are scheduled', () => {
    expect(
      overheadReserveHours({
        phase: 'harvest',
        workerCount: 2,
        assetCount: 5,
        livestockHead: 40,
      }),
    ).toBe(1.935);
    expect(
      overheadReserveHours({
        phase: 'spring',
        workerCount: 1,
        assetCount: 0,
        livestockHead: 0,
      }),
    ).toBe(0.5);
    expect(
      overheadReserveHours({
        phase: 'planting',
        workerCount: 2,
        assetCount: 0,
        livestockHead: 0,
      }),
    ).toBe(1.5);

    expect(fieldHoursAvailable(20, 1.935)).toBe(18.065);
    expect(reserveAccountingOk(18.065, 1.935, 20)).toBe(true);
    expect(reserveAccountingOk(18.1, 1.935, 20)).toBe(false);
  });

  test('deferral buys field hours now and accrues debt later', () => {
    expect(upkeepReserve(1_000, 0.05, false)).toEqual({
      reserveCents: 50,
      debtCents: 0,
    });
    expect(upkeepReserve(1_000, 0.05, true)).toEqual({
      reserveCents: 50,
      debtCents: 50,
    });

    expect(upkeepDebtLevel(9)).toBe('low');
    expect(upkeepDebtLevel(20)).toBe('medium');
    expect(upkeepDebtLevel(30)).toBe('high');
    expect(deferredDebtPoints(2, 7)).toBe(2);
    expect(deferredDebtPoints(2, 8)).toBe(4);
    expect(neglectUpliftPct(10, 'breakdown')).toBe(0.02);
    expect(neglectUpliftPct(10, 'escape')).toBeCloseTo(0.016, 6);
    expect(neglectUpliftPct(10, 'inspection_failure')).toBeCloseTo(0.024, 6);
    expect(assetDebtHaircutPct(10)).toBe(0.01);

    const deferred = deferUpkeepItem(DEFERRED_DUE, 6);
    expect(deferred.status).toBe('deferred');
    expect(deferred.deferredFromDay).toBe(6);
    expect(completeUpkeepItem(deferred).status).toBe('done');
    expect(dueWindowOpen(DEFERRED_DUE, 30)).toBe(true);
    expect(dueWindowOpen(DEFERRED_DUE, 31)).toBe(false);
  });

  test('deferral trade-offs and debt aggregation follow the ledger', () => {
    const trade = deferralTradeoff(DEFERRED_DUE, 7);
    expect(trade.fieldHoursGained).toBe(2);
    expect(trade.debtPointsAccrued).toBe(1);
    expect(trade.expectedExtraCostCents).toBe(200);

    const debt = upkeepDebtByCategory([
      DEFERRED_DEF,
      { ...DEFERRED_DEF, id: 'UP-2', status: 'done', deferredFromDay: 0 },
      { ...DEFERRED_DUE, id: 'UP-3', status: 'due', deferredFromDay: 0 },
    ]);
    expect(debt.machinery).toBe(1);
    expect(debt.records).toBe(0);
    expect(Object.keys(debt).sort()).toEqual([...UPKEEP_CATEGORIES].sort());
    expect(upkeepDebtLevels([DEFERRED_DEF]).machinery).toBe('low');
  });
});

// @lat: [[unit-engine#Engine unit tests#machine calibration and parts]]
describe('machine calibration and parts', () => {
  test('calibration routines are interval gated and paid in worker hours', () => {
    expect(CALIBRATION_KINDS).toEqual([
      'planter',
      'sprayer',
      'combine',
      'tyres',
      'cultivator_depth',
      'irrigation',
      'tmr_mixer',
      'thermostat',
      'milking_parlor',
      'mower',
      'baler',
      'mulcher',
    ]);
    expect(CALIBRATION_WORKER_HOURS).toEqual({
      planter: 1,
      sprayer: 1,
      combine: 2,
      tyres: 0.5,
      cultivator_depth: 1,
      irrigation: 1,
      tmr_mixer: 1,
      thermostat: 1,
      milking_parlor: 1.5,
      mower: 1,
      baler: 1,
      mulcher: 1,
    });
    expect(calibrationDue('sprayer', 0, 180)).toBe(true);
    expect(calibrationDue('sprayer', 0, 181)).toBe(true);
    expect(calibrationDue('planter', 0, 365)).toBe(true);
    expect(calibrationDue('planter', 0, 366)).toBe(true);
    expect(calibrationDue('planter', 100, 100)).toBe(false);
    expect(
      seedRateErrorPct({ targetPlantsPerAc: 1000, actualPlantsPerAc: 900 }),
    ).toBe(0.1);
    expect(unevenEmergencePenaltyPct(0.1)).toBe(0.01);
    expect(unevenEmergencePenaltyPct(0.5)).toBe(0.25);
    expect(unevenEmergencePenaltyPct(2)).toBe(1);
    expect(
      sprayerAppliedRateErrorPct({
        targetRateLbPerAcre: 1,
        actualRateLbPerAcre: 0.9,
      }),
    ).toBe(0.1);
    expect(
      gpsOverlapReductionPct({ autosteer: true, rtkAvailable: true }),
    ).toBe(0.1);
    expect(
      gpsOverlapReductionPct({ autosteer: true, rtkAvailable: false }),
    ).toBe(0);
    expect(
      gpsOverlapReductionPct({
        autosteer: true,
        rtkAvailable: false,
        rtkLapsedDays: 3,
      }),
    ).toBe(0.05);
    expect(partsLeadDays(true, true)).toBe(2);
    expect(partsLeadDays(false, false)).toBe(7);
    expect(partsLeadDays(false, true)).toBe(14);
    expect(winterisationDue(false, true)).toBe(true);
    expect(winterisationDue(true, true)).toBe(false);
  });

  test('baler and mulcher debits are interval gated and bounded', () => {
    expect(CALIBRATION_INTERVAL_DAYS.baler).toBe(365);
    expect(CALIBRATION_INTERVAL_DAYS.mulcher).toBe(365);
    expect(calibrationDue('baler', 0, 365)).toBe(true);
    expect(calibrationDue('mulcher', 0, 364)).toBe(false);
    expect(balerCalibrationLossPct(false)).toBe(0);
    expect(mulcherCalibrationLossPct(false)).toBe(0);
    expect(balerCalibrationLossPct(true)).toBeLessThanOrEqual(10);
    expect(mulcherCalibrationLossPct(true)).toBeLessThanOrEqual(10);
    expect(balerCalibrationLossPct(true)).toBeGreaterThan(0);
    expect(mulcherCalibrationLossPct(true)).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CALIBRATION_KINDS).not.toBeAny();
expectTypeOf(CALIBRATION_WORKER_HOURS).not.toBeAny();
expectTypeOf(UPKEEP_CATEGORIES).not.toBeAny();
expectTypeOf(assetDebtHaircutPct).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(calibrationDue).not.toBeAny();
expectTypeOf(completeUpkeepItem).not.toBeAny();
expectTypeOf(createLaborSystem).not.toBeAny();
expectTypeOf(deferUpkeepItem).not.toBeAny();
expectTypeOf(deferralTradeoff).not.toBeAny();
expectTypeOf(deferredDebtPoints).not.toBeAny();
expectTypeOf(dueWindowOpen).not.toBeAny();
expectTypeOf(fieldHoursAvailable).not.toBeAny();
expectTypeOf(gpsOverlapReductionPct).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(neglectUpliftPct).not.toBeAny();
expectTypeOf(overheadReserveHours).not.toBeAny();
expectTypeOf(partsLeadDays).not.toBeAny();
expectTypeOf(reserveAccountingOk).not.toBeAny();
expectTypeOf(seedRateErrorPct).not.toBeAny();
expectTypeOf(sprayerAppliedRateErrorPct).not.toBeAny();
expectTypeOf(unevenEmergencePenaltyPct).not.toBeAny();
expectTypeOf(upkeepDebtByCategory).not.toBeAny();
expectTypeOf(upkeepDebtLevel).not.toBeAny();
expectTypeOf(upkeepDebtLevels).not.toBeAny();
expectTypeOf(upkeepReserve).not.toBeAny();
expectTypeOf(winterisationDue).not.toBeAny();
