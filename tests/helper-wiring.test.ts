import { describe, expect, test } from 'bun:test';
import {
  cohortSurvivorProjection,
  survivorsAfterDays,
} from '../src/farmbench/engine/calibrated-livestock.ts';
import {
  bulkTankObservation,
  headWeightedTankTempC,
} from '../src/farmbench/engine/dairy-operations.ts';
import {
  plantingRotationQuality,
  withPlantingHistoryQuality,
} from '../src/farmbench/engine/field-history.ts';
import {
  inspectNonCropPolicy,
  type NonCropPolicyRecord,
  nonCropInspectionKey,
  underwriterInspection,
} from '../src/farmbench/engine/non-crop-insurance.ts';
import {
  carryoverNitrateCredit,
  nitrateCreditDecay,
} from '../src/farmbench/engine/nutrient-timing.ts';
import { residueTestFromLot } from '../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { sprayerHygieneToolEntries } from '../src/farmbench/tools/registry/sprayer-hygiene.ts';
import type { ToolInvocationContext } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#helper-wiring]]
function stateFixture(): FarmState {
  return {
    clock: { yearIndex: 2, day: 120, phase: 'night', ticks: 1000 },
    finance: { cashCents: 1_000_000 },
    programsState: { applications: [], funds: {} },
    machinery: { machines: [] },
    fields: [],
    extendedSystems: {},
  } as unknown as FarmState;
}

const policy: NonCropPolicyRecord = {
  policyId: 'sprayer-01',
  sumInsuredCents: 500_000,
  rate: 0.02,
  renewalDay: 90,
  deductibleCents: 10_000,
  carriedCents: 500_000,
  requiredCents: 400_000,
};

describe('EC-011 helpers gain live readouts', () => {
  test('head-weighted tank temperature feeds the bulk-tank observation', () => {
    const herds = [
      { head: 40, tankTempC: 3 },
      { head: 10, tankTempC: 9 },
    ];
    expect(headWeightedTankTempC(herds)).toBe(4.2);
    const observation = bulkTankObservation(herds);
    expect(observation.tankTempC).toBe(4.2);
    expect(observation.coolingOk).toBe(false);
    expect(observation.dumpShare).toBeGreaterThan(0);
    expect(observation).not.toHaveProperty('ledger');
  });

  test('survivor projection is advisory and never credits deaths', () => {
    const projection = cohortSurvivorProjection('swine_finish', 100, 30);
    expect(projection.projectedSurvivors).toBe(
      survivorsAfterDays('swine_finish', 100, 30),
    );
    expect(projection.projectedLosses).toBeGreaterThanOrEqual(0);
    expect(projection.advisoryOnly).toBe(true);
    expect(projection.head).toBe(100);
    expect(projection).not.toHaveProperty('state');
  });
});

describe('SC-B004 helpers gain live callers with state-derived dedupe', () => {
  test('nitrate credit decays and dedupes by application identity', () => {
    expect(nitrateCreditDecay(100, 60)).toBe(50);
    const application = { id: 'app-1', lbNPerAcre: 100, applicationDay: 60 };
    const once = carryoverNitrateCredit([application], 120);
    const twice = carryoverNitrateCredit([application, application], 120);
    expect(once.totalLbNPerAcre).toBe(50);
    expect(twice).toEqual(once);
    expect(twice.credits).toHaveLength(1);
  });

  test('inspection result is keyed by policy and year, never credits', () => {
    const state = stateFixture();
    const clean = inspectNonCropPolicy(state, policy);
    expect(clean.premiumUpliftPct).toBe(0);
    expect(clean.exclusions).toEqual([]);
    expect(clean.key).toBe(nonCropInspectionKey(policy.policyId, 2));

    const flagged = {
      ...state,
      programsState: {
        applications: [`noncrop_records_missing:${policy.policyId}:2`],
        funds: {},
      },
    } as FarmState;
    const inspected = inspectNonCropPolicy(flagged, policy);
    expect(inspected.exclusions).toContain('RECORDS_INADEQUATE');
    expect(inspected.premiumUpliftPct).toBe(
      underwriterInspection(0, true).premiumUpliftPct,
    );
    expect(inspected.key).toBe(clean.key);
    expect(flagged.finance.cashCents).toBe(1_000_000);
  });

  test('manage_sprayer residue_test is a deterministic advisory readout', () => {
    const tool = sprayerHygieneToolEntries.find(
      (entry) => entry.tool.name === 'manage_sprayer',
    );
    expect(tool).toBeDefined();
    const state = stateFixture();
    if (tool === undefined) throw new Error('missing manage_sprayer tool');
    const invoke = tool.tool.invoke;
    const context = { seed: 'seed-1' } as ToolInvocationContext;
    const first = invoke(
      state,
      { action: 'residue_test', lotId: 'LOT-1' },
      context,
    );
    const second = invoke(
      state,
      { lotId: 'LOT-1', action: 'residue_test' },
      context,
    );
    expect(first.code).toBe('OK');
    expect(second.data).toEqual(first.data);
    expect(first.data).toMatchObject({ advisoryOnly: true, lotId: 'LOT-1' });
    const expected = residueTestFromLot('LOT-1', 'seed-1', state.clock.day);
    expect((first.data as { detected: boolean }).detected).toBe(
      expected.detected,
    );
    expect(first.state).toBe(state);
  });

  test('planting quality seeds history once per crop year', () => {
    const field = {
      id: 'F-1',
      acres: 100,
      fieldHistory: [],
      zoneHistories: {},
      zones: [],
    } as unknown as Parameters<typeof withPlantingHistoryQuality>[0];
    const seeded = withPlantingHistoryQuality(field, 'corn', 3);
    const replayed = withPlantingHistoryQuality(seeded, 'corn', 3);
    expect(seeded.fieldHistory).toHaveLength(1);
    expect(replayed.fieldHistory).toHaveLength(1);
    expect(seeded.initialQuality).toBe(
      plantingRotationQuality(field, 'corn', 3),
    );
    expect(replayed.initialQuality).toBe(seeded.initialQuality);
  });
});
