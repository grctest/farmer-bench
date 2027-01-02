/** Implementation regressions for the row-crop tractor 150 open findings F-01..F-07. */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { machineTierAllowedFor } from '../../../src/farmbench/engine/equipment-acquisition.ts';
import {
  checkMachineConfigure,
  machineRepairQuote,
  repairDowntimeDays,
  SWITCH_TRAVEL_KMH,
  travelSpeedKphFor,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-row-crop-tractor-150]]
const catalog = await loadCatalogBundle();
const tractorEquipmentId = 'row_crop_tractor_150';

/** Opening state with the T2 qualification and the tractor removed for a rebuy. */
function stateWithoutTractor(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    machinery: {
      ...state.machinery,
      operatorQualifiedTiers: ['T2'],
      machines: state.machinery.machines.filter(
        (machine) => machine.equipmentId !== tractorEquipmentId,
      ),
    },
  };
}

function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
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
      machineId: 'M-RC150',
      condition: 10,
      engineHours: 100,
      resaleValueCents: 1_000_000,
      fullConditionValueCents: 7_000_000,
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

describe('F-02 used purchase mints a used-market basis, not the new price', () => {
  test('a used tractor carries a bounded day-one haircut off the used price', () => {
    const state = stateWithoutTractor();
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('buy_machine missing');
    const result = tool.invoke(
      state,
      { equipmentId: tractorEquipmentId, used: true },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const minted = result.state.machinery.machines.find(
      (machine) =>
        machine.machineId ===
        String((result.data as Record<string, unknown>)['machineId']),
    );
    expect(minted).toBeDefined();
    if (minted === undefined) return;
    const price = minted.purchaseCostCents ?? 0;
    expect(price).toBeGreaterThan(0);
    expect(minted.resaleValueCents).toBeGreaterThan(price * 0.5);
    expect(minted.resaleValueCents).toBeLessThan(price);
  });

  test('a new tractor still stamps fullConditionValueCents === purchase price', () => {
    const state = stateWithoutTractor();
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('buy_machine missing');
    const result = tool.invoke(
      state,
      { equipmentId: tractorEquipmentId },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const minted = result.state.machinery.machines.find(
      (machine) =>
        machine.machineId ===
        String((result.data as Record<string, unknown>)['machineId']),
    );
    expect(minted?.fullConditionValueCents).toBe(minted?.purchaseCostCents);
  });
});

describe('F-03 one travel rating drives the switch trip', () => {
  test('the catalog 30 kph drives the switch trip; 8 kph is only the fallback', () => {
    const catalogSpeed = travelSpeedKphFor(
      tractorEquipmentId,
      catalog.equipment,
    );
    expect(catalogSpeed).toBe(30);
    expect(SWITCH_TRAVEL_KMH).toBe(8);
    const withCatalog = checkMachineConfigure({
      powerHp: 150,
      operation: 'plant',
      nextAttachmentId: 'planter_16row',
      switchTravelKmh: catalogSpeed,
    });
    const withoutRating = checkMachineConfigure({
      powerHp: 150,
      operation: 'plant',
      nextAttachmentId: 'planter_16row',
    });
    if (!withCatalog.ok || !withoutRating.ok) {
      throw new Error('planter should configure');
    }
    expect(withCatalog.switchKm).toBe(15);
    expect(withoutRating.switchKm).toBe(0.5 * SWITCH_TRAVEL_KMH);
  });

  test('the single-rating decision is documented at the resolver', () => {
    expect(source('engine/machinery.ts')).toContain('One travel rating');
  });
});

describe('F-04 the legacy 4%/yr auction constants are gone', () => {
  test('no dead 0.04 / 0.4 auction constants remain in the engine', () => {
    const text = source('engine/machinery.ts');
    expect(text).not.toContain('AUCTION_AGE_DEPRECIATION_PER_YEAR');
    expect(text).not.toContain('AUCTION_MIN_AGE_FACTOR');
  });
});

describe('F-05 refuel reserve is the machine tank floor, not yard stock', () => {
  test('the tool description names the machine-tank 5 L floor', () => {
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel missing');
    expect(tool.description).toContain(
      '5 L fuel reserve is a floor on the machine',
    );
  });
});

describe('F-06 certification persists operatorQualifiedTiers', () => {
  test('an unqualified farm is refused and a T2 stamp admits T2 kit', () => {
    const state = buildStartingState(catalog);
    const bare: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        operatorQualifiedTiers: [],
      },
      labour: state.labour === undefined ? undefined : { ...state.labour, workers: [] },
    };
    expect(machineTierAllowedFor(bare, 'T2')).toBe(false);
    expect(
      machineTierAllowedFor(
        {
          ...bare,
          machinery: { ...bare.machinery, operatorQualifiedTiers: ['T2'] },
        },
        'T2',
      ),
    ).toBe(true);
    expect(machineTierAllowedFor(bare, 'T1')).toBe(true);
  });

  test('the equipment_training exam writes the persisted tier stamp', () => {
    expect(source('engine/workforce.ts')).toContain(
      "certification === 'equipment_training'",
    );
    expect(source('engine/workforce.ts')).toContain('operatorQualifiedTiers');
  });
});

describe('F-07 the configure gate is the hard horsepower gate', () => {
  test('a 200-hp implement is refused on the 150-hp tractor at configure time', () => {
    const refused = checkMachineConfigure({
      powerHp: 150,
      operation: 'harvest',
      nextAttachmentId: 'beet_defoliator_lifter',
      requiredPowerHp: 200,
    });
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(refused.requiredPowerHp).toBe(200);
    expect(refused.offeredPowerHp).toBe(150);
  });

  test('a 150-hp planter still binds to the 150-hp tractor', () => {
    const check = checkMachineConfigure({
      powerHp: 150,
      operation: 'plant',
      nextAttachmentId: 'planter_16row',
      requiredPowerHp: 150,
    });
    expect(check.ok).toBe(true);
  });
});
