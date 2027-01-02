/** Implementation regressions for the row-crop tractor 300 findings F-01..F-09. */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  machineTierAllowedFor,
} from '../../../src/farmbench/engine/equipment-acquisition.ts';
import {
  checkMachineConfigure,
  MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP,
  machineColdExposureLossPct,
  machineRepairQuote,
  repairDowntimeDays,
  SWITCH_TRAVEL_KMH,
  travelSpeedKphFor,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const tractorEquipmentId = 'row_crop_tractor_300';

function qualifiedState(cashCents?: number): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    ...(cashCents === undefined
      ? {}
      : { finance: { ...state.finance, cashCents } }),
    machinery: { ...state.machinery, operatorQualifiedTiers: ['T3'] },
  };
}

function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

describe('F-01 breakdown readiness follows current condition', () => {
  test('a condition-10 breakdown is a 5-day queue; condition 80 is 2 days', () => {
    const base = {
      conditionGain: 20,
      express: false,
      partsInStock: true,
      peakSeason: false,
      vendor: 'dealer' as const,
    };
    expect(repairDowntimeDays({ ...base, breakdownCondition: 10 })).toBe(5);
    expect(repairDowntimeDays({ ...base, breakdownCondition: 80 })).toBe(2);
  });

  test('the breakdown quote forwards machine.condition into the downtime', () => {
    const machine = {
      machineId: 'M-RCT300',
      condition: 10,
      engineHours: 100,
      resaleValueCents: 1_000_000,
      fullConditionValueCents: 16_000_000,
      purchaseCostCents: 16_000_000,
      acquisitionYearIndex: 0,
      acquisitionDay: 1,
    };
    const wrecked = machineRepairQuote({
      machine: machine as never,
      conditionGain: 20,
      express: false,
      partsInStock: true,
      peakSeason: false,
      vendor: 'dealer',
      breakdown: true,
    });
    const healthy = machineRepairQuote({
      machine: { ...machine, condition: 80 } as never,
      conditionGain: 20,
      express: false,
      partsInStock: true,
      peakSeason: false,
      vendor: 'dealer',
      breakdown: true,
    });
    expect(wrecked.days).toBe(5);
    expect(healthy.days).toBe(2);
  });
});

describe('F-05 used purchase mints a used-market basis, not the new price', () => {
  test('a used 300-hp tractor carries a bounded day-one haircut off the used price', () => {
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('buy_machine missing');
    const result = tool.invoke(
      qualifiedState(),
      { equipmentId: tractorEquipmentId, used: true },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const minted = result.state.machinery.machines.find(
      (machine) =>
        machine.machineId === String(dataOf(result)['machineId']),
    );
    expect(minted).toBeDefined();
    if (minted === undefined) return;
    const price = minted.purchaseCostCents ?? 0;
    expect(price).toBe(8_400_000);
    expect(minted.resaleValueCents).toBeGreaterThanOrEqual(price * 0.7);
    expect(minted.resaleValueCents).toBeLessThan(price);
  });

  test('a new 300-hp tractor still stamps fullConditionValueCents === purchase price', () => {
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('buy_machine missing');
    const result = tool.invoke(
      qualifiedState(20_000_000),
      { equipmentId: tractorEquipmentId },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const minted = result.state.machinery.machines.find(
      (machine) =>
        machine.machineId === String(dataOf(result)['machineId']),
    );
    expect(minted?.fullConditionValueCents).toBe(minted?.purchaseCostCents);
  });
});

describe('F-02 the legacy 4%/yr auction constants are gone', () => {
  test('no dead 0.04 / 0.4 auction constants remain in the engine', () => {
    const text = source('engine/machinery.ts');
    expect(text).not.toContain('AUCTION_AGE_DEPRECIATION_PER_YEAR');
    expect(text).not.toContain('AUCTION_MIN_AGE_FACTOR');
  });
});

describe('F-03 machinery-system helpers are exported for external probes', () => {
  test('lay-up, odometer, delivery and maintenance helpers are exported', () => {
    const text = source('engine/machinery-system.ts');
    expect(text).toContain('export function applyMachineLayUp(');
    expect(text).toContain('export function applyDeliveryNotices(');
    expect(text).toContain('export function applyMachineOdometer(');
    expect(text).toContain('export function runScheduledMaintenance(');
  });
});

describe('F-04 pre-purchase catalog row is published, owned fleet is state-derived', () => {
  test('get_machinery_status lists the 300 tractor catalog row before acquisition', () => {
    const tool = findTool('get_machinery_status');
    if (tool === undefined) throw new Error('get_machinery_status missing');
    const before = tool.invoke(qualifiedState(), {}, { catalog });
    const catalogRow = (
      dataOf(before)['equipmentCatalog'] as
        | readonly Record<string, unknown>[]
        | undefined
    )?.find((row) => row['equipmentId'] === tractorEquipmentId);
    expect(catalogRow).toBeDefined();
    expect(catalogRow?.['purchasePriceCents']).toBe(16_000_000);
    expect(catalogRow?.['usedPriceCents']).toBe(8_400_000);
    const beforeMachines = dataOf(before)['machines'] as
      | readonly Record<string, unknown>[]
      | undefined;
    expect(
      beforeMachines?.some((row) => row['equipmentId'] === tractorEquipmentId),
    ).toBe(false);
  });
});

describe('F-06 the catalog travel rating drives the switch trip', () => {
  test('the 30 kph catalog rating drives the switch trip; 8 kph is the fallback', () => {
    const catalogSpeed = travelSpeedKphFor(tractorEquipmentId, catalog.equipment);
    expect(catalogSpeed).toBe(30);
    expect(SWITCH_TRAVEL_KMH).toBe(8);
    const withCatalog = checkMachineConfigure({
      powerHp: 300,
      operation: 'plant',
      nextAttachmentId: 'planter_16row',
      switchTravelKmh: catalogSpeed,
    });
    const withoutRating = checkMachineConfigure({
      powerHp: 300,
      operation: 'plant',
      nextAttachmentId: 'planter_16row',
    });
    if (!withCatalog.ok || !withoutRating.ok) {
      throw new Error('planter should configure');
    }
    expect(withCatalog.switchKm).toBe(15);
    expect(withoutRating.switchKm).toBe(0.5 * SWITCH_TRAVEL_KMH);
  });
});

describe('F-07 the configure gate is the hard horsepower gate', () => {
  test('a 200-hp implement passes on the 300-hp tractor; 400 hp is refused', () => {
    const accepted = checkMachineConfigure({
      powerHp: 300,
      operation: 'harvest',
      nextAttachmentId: 'beet_defoliator_lifter',
      requiredPowerHp: 200,
    });
    expect(accepted.ok).toBe(true);
    const refused = checkMachineConfigure({
      powerHp: 300,
      operation: 'harvest',
      nextAttachmentId: 'beet_defoliator_lifter',
      requiredPowerHp: 400,
    });
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(refused.requiredPowerHp).toBe(400);
    expect(refused.offeredPowerHp).toBe(300);
  });
});

describe('F-08 cold exposure carries an annual night cap', () => {
  test('the cap is published and cold exposure loss scales with freeze', () => {
    expect(MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP).toBeGreaterThan(0);
    expect(machineColdExposureLossPct(5, 0)).toBe(0);
    expect(machineColdExposureLossPct(-10, 0.25)).toBeGreaterThan(0);
    expect(source('engine/machinery-system.ts')).toContain(
      'MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP',
    );
  });
});

describe('F-09 T3 acquisition is gated on operator qualification', () => {
  test('a fresh farm is refused T3 and a qualified farm is admitted', () => {
    const bare = buildStartingState(catalog);
    expect(machineTierAllowedFor(bare, 'T3')).toBe(false);
    expect(machineTierAllowedFor(bare, 'T1')).toBe(true);
    expect(machineTierAllowedFor(qualifiedState(), 'T3')).toBe(true);
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('buy_machine missing');
    const refused = tool.invoke(
      bare,
      { equipmentId: tractorEquipmentId, used: true },
      { catalog },
    );
    expect(refused.code).toBe('TIER_NOT_QUALIFIED');
    expect(dataOf(refused)['enablingTool']).toBe('manage_workforce');
  });
});
