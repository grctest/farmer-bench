/** GD-01..GD-13 regressions for the grain-dryer entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { AUTOMATION_ASSET_PROFILES } from '../../../src/farmbench/engine/automation-profiles.ts';
import {
  effectiveGradeForLot,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from '../../../src/farmbench/engine/drying.ts';
import {
  applyStructureWeatherDamage,
  DRYER_BUILD_SPEC,
  DRYER_SERVICE_COST_CENTS,
  protectAssetsFromFlood,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { dryerResaleValueCents } from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { scoreFarmRun } from '../../../src/farmbench/engine/scoring.ts';
import { assertDryerAssetState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

const catalog = await loadCatalogBundle();
const SEED = 'equipment-grain-dryer-gd';

function lotState(
  overrides: Partial<FarmState> = {},
  lot: Partial<FarmState['inventory'][number]> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: 'L-GD',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 1_000 * 500,
        moisturePct: 20,
        grade: 'US No. 2',
        ...lot,
      },
    ],
    ...overrides,
  };
}

function manageStorage(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

describe('GD-01 dryer acquisition', () => {
  test('build_dryer debits once and stamps the engine basis', () => {
    const state = lotState();
    const built = manageStorage(state, { action: 'build_dryer' });
    expect(built.code).toBe('OK');
    expect(built.state.dryer?.fullResaleValueCents).toBe(
      DRYER_BUILD_SPEC.fullResaleValueCents,
    );
    expect(built.state.dryer?.conditionPct).toBe(100);
    expect(built.state.finance.cashCents).toBe(
      state.finance.cashCents - DRYER_BUILD_SPEC.costCents,
    );
    const again = manageStorage(built.state, { action: 'build_dryer' });
    expect(again.code).toBe('ALREADY_INSTALLED');
    expect(again.state.finance.cashCents).toBe(built.state.finance.cashCents);
  });

  test('set_drying_temp refuses without a dryer and names build_dryer', () => {
    const state = lotState();
    const result = manageStorage(state, {
      action: 'set_drying_temp',
      cropId: 'corn',
      temperatureC: 50,
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(result)['enablingAction']).toBe('build_dryer');
    expect(result.state.dryer).toBeUndefined();
  });
});

describe('GD-02 dryer disposal and NAV', () => {
  const dryer: NonNullable<FarmState['dryer']> = {
    id: 'dryer-on-farm',
    capacityBuPerHour: 500,
    fuelLitresPerBu: 0.0757,
    fullResaleValueCents: 1_000_000,
    conditionPct: 80,
  };

  test('sell_dryer posts net once, drops the dryer and its controller', () => {
    const base = lotState({ dryer });
    const withController: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-1',
              kind: 'grain_dryer_controller',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      } as FarmState['extendedSystems'],
    };
    const sold = manageStorage(withController, { action: 'sell_dryer' });
    expect(sold.code).toBe('OK');
    expect(sold.state.dryer).toBeUndefined();
    expect(
      sold.state.extendedSystems?.automationAssets?.assets ?? [],
    ).toHaveLength(0);
    const gross = dryerResaleValueCents(dryer);
    expect(dataOf(sold)['grossCents']).toBe(gross);
    expect(dataOf(sold)['netCents']).toBe(
      gross - Math.round(gross * 0.03) - 15_000,
    );
    const cashAfter = sold.state.finance.cashCents;
    expect(cashAfter).toBe(
      withController.finance.cashCents + (dataOf(sold)['netCents'] as number),
    );
    const second = manageStorage(sold.state, { action: 'sell_dryer' });
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect(second.state.finance.cashCents).toBe(cashAfter);
  });

  test('farm NAV includes the dryer resale basis', () => {
    const without = lotState();
    const withDryer = lotState({ dryer });
    const scoreWithout = scoreFarmRun(without, without);
    const scoreWith = scoreFarmRun(withDryer, withDryer);
    expect(scoreWith.terminal.dryer).toBeGreaterThan(0);
    expect(scoreWith.terminal.total).toBeGreaterThan(
      scoreWithout.terminal.total,
    );
  });
});

describe('GD-03 dryer wear, breakdown, service and alert', () => {
  test('a 10h batch lowers condition and a broken dryer can be repaired once', () => {
    const dryer: NonNullable<FarmState['dryer']> = {
      id: 'dryer-on-farm',
      capacityBuPerHour: 500,
      fuelLitresPerBu: 0.0757,
      fullResaleValueCents: 1_000_000,
      conditionPct: 0.5,
    };
    const state = lotState(
      { dryer },
      { quantity: 5_000, valueCents: 2_500_000 },
    );
    const dried = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-GD',
      targetMoisturePct: 15,
    });
    expect(dried.code).toBe('OK');
    expect(dried.state.dryer?.conditionPct).toBe(0);
    expect(dried.state.dryer?.outOfService).toBe(true);
    const cashBeforeRepair = dried.state.finance.cashCents;
    const repaired = manageStorage(dried.state, { action: 'repair_dryer' });
    expect(repaired.code).toBe('OK');
    expect(repaired.state.dryer?.conditionPct).toBe(100);
    expect(repaired.state.dryer?.outOfService).toBeUndefined();
    expect(repaired.state.finance.cashCents).toBe(
      cashBeforeRepair - DRYER_SERVICE_COST_CENTS,
    );
    const secondRepair = manageStorage(repaired.state, {
      action: 'repair_dryer',
    });
    expect(secondRepair.code).toBe('PRECONDITION_FAILED');
    expect(secondRepair.state.finance.cashCents).toBe(
      repaired.state.finance.cashCents,
    );
  });

  test('a worn dryer publishes a pre-failure condition alert', () => {
    const worn = lotState({
      dryer: {
        id: 'dryer-on-farm',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.0757,
        conditionPct: 10,
      },
    });
    const observation = buildObservation(worn);
    const alerts = JSON.stringify(observation);
    expect(alerts).toContain('storage:dryer_condition:dryer-on-farm');
  });
});

describe('GD-05 storm and flood reach the dryer', () => {
  test('storm damage lowers dryer condition and flood protection spares it', () => {
    const dryer: NonNullable<FarmState['dryer']> = {
      id: 'dryer-on-farm',
      capacityBuPerHour: 500,
      fuelLitresPerBu: 0.0757,
      fullResaleValueCents: 1_000_000,
      conditionPct: 90,
    };
    const state = lotState({ dryer });
    const stormed = applyStructureWeatherDamage(state, {
      eventId: 'storm',
      severity: 1,
      clock: state.clock,
    });
    expect(stormed.state.dryer?.conditionPct ?? 100).toBeLessThan(90);
    expect(stormed.damagedIds).toContain('dryer-on-farm');

    const protectedState = protectAssetsFromFlood(
      lotState({ dryer }),
      ['dryer-on-farm'],
      state.clock.day,
      state.clock.yearIndex,
    ).state;
    expect(protectedState.dryer?.floodProtectedThroughDay).toBe(
      state.clock.day,
    );
    const spared = applyStructureWeatherDamage(protectedState, {
      eventId: 'storm-2',
      severity: 1,
      clock: state.clock,
    });
    expect(spared.state.dryer?.conditionPct).toBe(90);
  });
});

describe('GD-06 calibrated fuel band is exposed', () => {
  test('estimate publishes the band and the calibrated midpoint source', () => {
    const result = manageStorage(lotState(), {
      action: 'estimate',
      cropId: 'corn',
      bushels: 1_000,
      moisturePct: 20,
      maxMoisturePct: 15,
    });
    const band = dataOf(result)['fuelRateBand'] as {
      minGalPerBuPerPoint: number;
      maxGalPerBuPerPoint: number;
      source: string;
      calibrated: boolean;
    };
    expect(band.minGalPerBuPerPoint).toBe(0.018);
    expect(band.maxGalPerBuPerPoint).toBe(0.022);
    expect(band.source).toBe('calibrated_midpoint');
    expect(band.calibrated).toBe(true);

  });
});

describe('GD-07 drying preserves accumulated mycotoxin risk', () => {
  test('a badly wet lot remains sample after drying; a clean lot does not', () => {
    const wetHours = 400;
    const index = mycotoxinRiskIndex(30, 35, wetHours);
    expect(index).toBeGreaterThanOrEqual(SAMPLE_GRADE_MYCOTOXIN_THRESHOLD);
    const state = lotState(
      {},
      { moisturePct: 30, grainTemperatureC: 35, wetHoldingHours: wetHours },
    );
    const dried = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-GD',
      targetMoisturePct: 15,
    });
    expect(dried.code).toBe('OK');
    const lot = dried.state.inventory.find((item) => item.id === 'L-GD');
    expect(lot?.moisturePct).toBe(15);
    expect(lot?.dryingRiskSnapshot).toBeDefined();
    expect(effectiveGradeForLot(lot as never)).toBe('sample');

    const clean = lotState({}, { moisturePct: 20 });
    const cleanDried = manageStorage(clean, {
      action: 'dry_batch',
      lotId: 'L-GD',
      targetMoisturePct: 15,
    });
    const cleanLot = cleanDried.state.inventory.find(
      (item) => item.id === 'L-GD',
    );
    expect(effectiveGradeForLot(cleanLot as never)).not.toBe('sample');
  });
});

describe('GD-09 operator hours', () => {
  test('a 10h batch consumes owner hours and an over-cap batch is refused', () => {
    const state = lotState({}, { quantity: 5_000, valueCents: 2_500_000 });
    const dried = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-GD',
      targetMoisturePct: 15,
    });
    expect(dried.code).toBe('OK');
    const worked = dried.state.extendedSystems?.wellbeing?.workedHoursToday;
    expect(worked).toBeGreaterThanOrEqual(10);

    const bisy = lotState({}, { quantity: 5_000, valueCents: 2_500_000 });
    const baseWellbeing = bisy.extendedSystems?.wellbeing;
    if (baseWellbeing === undefined) throw new Error('missing wellbeing');
    const nearCap: FarmState = {
      ...bisy,
      extendedSystems: {
        ...bisy.extendedSystems,
        wellbeing: { ...baseWellbeing, workedHoursToday: 10 },
      },
    };
    const refused = manageStorage(nearCap, {
      action: 'dry_batch',
      lotId: 'L-GD',
      targetMoisturePct: 15,
    });
    expect(refused.code).toBe('OWNER_HOURS_EXCEEDED');
    expect(refused.state).toBe(nearCap);
  });
});

describe('GD-10 commercial drying alternative on overflow', () => {
  test('overflow quotes the commercial fee', () => {
    const state = lotState({}, { quantity: 10_000, valueCents: 5_000_000 });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-GD',
      targetMoisturePct: 15,
      availableHours: 10,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect(dataOf(result)['overflowBu']).toBe(5_000);
    expect(
      dataOf(result)['commercialDryingFeeCents'] as number,
    ).toBeGreaterThan(0);
    expect(dataOf(result)['commercialDryingAlternative']).toBe(
      'elevator_or_commercial',
    );
  });
});

describe('GD-11 controller scale gate', () => {
  test('the opening 40 ac farm meets the controller scale gate', () => {
    expect(AUTOMATION_ASSET_PROFILES.grain_dryer_controller.minScale).toBe(40);
  });
});

describe('GD-12 refuel names the build tool', () => {
  test('refuel without a dryer names build_dryer', () => {
    const result = manageStorage(lotState(), {
      action: 'refuel_dryer',
      amountCents: 10_000,
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(result)['enablingAction']).toBe('build_dryer');
  });
});

describe('GD-13 dryer fuel invariant band', () => {
  test('accepts a calibrated rate and rejects an impossible one', () => {
    const valid = lotState({
      dryer: {
        id: 'dryer-on-farm',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.0757,
        fullResaleValueCents: 1_000_000,
      },
    });
    expect(() => assertDryerAssetState(valid)).not.toThrow();
    const invalid = lotState({
      dryer: {
        id: 'dryer-on-farm',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.001,
        fullResaleValueCents: 1_000_000,
      },
    });
    expect(() => assertDryerAssetState(invalid)).toThrow();
  });
});
