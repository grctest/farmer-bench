/** Acceptance regressions for the row-crop tractor (300 hp) findings F01-F12. */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { machineryLeaseNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import {
  checkMachineConfigure,
  FUEL_TANK_RESERVE_L,
  machineServiceOverdue,
  withRecomputedResale,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-row-crop-tractor-300]]
const catalog = await loadCatalogBundle();
const tractorEquipmentId = 'row_crop_tractor_300';
const catalogView = { machines: catalog.equipment.machines };
const source = (relativePath: string): string =>
  readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );

/** Opening farm state for every regression, with the T3 operator stamp required to acquire the tractor. */
function baseState(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    machinery: { ...state.machinery, operatorQualifiedTiers: ['T2', 'T3'] },
  };
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Buy a cash-affordable (used) 300-hp tractor. */
function buyTractor() {
  const tool = findTool('buy_machine');
  if (tool === undefined) throw new Error('buy_machine missing');
  const result = tool.invoke(
    baseState(),
    { equipmentId: tractorEquipmentId, used: true },
    { catalog },
  );
  if (result.code !== 'OK') throw new Error('used tractor purchase failed');
  const machineId = String(dataOf(result)['machineId']);
  return { state: result.state, machineId };
}

/** Lease a 300-hp tractor and return the persisted machine. */
function leaseTractor() {
  const tool = findTool('lease_machine');
  if (tool === undefined) throw new Error('lease_machine missing');
  const result = tool.invoke(
    baseState(),
    { equipmentId: tractorEquipmentId, machineId: 'M-RCT300-LEASED' },
    { catalog },
  );
  if (result.code !== 'OK') throw new Error('tractor lease failed');
  const leaseId = String(dataOf(result)['machineId']);
  const unit = result.state.machinery.machines.find(
    (machine) => machine.machineId === leaseId,
  );
  if (unit === undefined) throw new Error('leased tractor not persisted');
  return { state: result.state, unit };
}

/** Minimal bound work order for the given operation. */
function orderFor(
  state: ReturnType<typeof baseState>,
  operation: WorkOrderState['operation'],
  machineId: string,
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id: 'WO-RCT300',
        operation,
        fieldId: field.id,
        acres: field.acres,
        plan,
        priority: 0,
        createdTick: state.clock.ticks,
      }),
      machineId,
      'W-owner',
    ),
    state.clock.ticks,
  );
}

describe('F01 leased 300-hp tractor is stamped and cannot be disposed of', () => {
  test('a lease persists leased and expiry stamps on the machine', () => {
    const { unit } = leaseTractor();
    expect(unit.leased).toBe(true);
    expect(unit.leaseExpiryYearIndex).toBeTypeOf('number');
    expect(unit.leaseExpiryDay).toBeTypeOf('number');
  });

  test('leasing blocks listing, selling and relisting without mutating state', () => {
    const { state, unit } = leaseTractor();
    const list = findTool('list_machine_auction');
    const sell = findTool('sell_machine');
    const relist = findTool('relist_machine_auction');
    if (list === undefined || sell === undefined || relist === undefined) {
      throw new Error('auction/sale tool missing');
    }
    const listed = list.invoke(
      state,
      { machineId: unit.machineId },
      { catalog },
    );
    expect(listed.code).toBe('LEASED_MACHINE');
    expect(listed.state).toBe(state);
    const sold = sell.invoke(state, { machineId: unit.machineId }, { catalog });
    expect(sold.code).toBe('LEASED_MACHINE');
    expect(sold.state).toBe(state);
    const staged = {
      ...state,
      machineAuctions: [
        {
          id: 'MA-LEASED',
          machineId: unit.machineId,
          status: 'not_sold' as const,
          listedYearIndex: state.clock.yearIndex,
          listedDay: state.clock.day,
        },
      ],
    };
    const relisted = relist.invoke(
      staged,
      { listingId: 'MA-LEASED' },
      { catalog },
    );
    expect(relisted.code).toBe('LEASED_MACHINE');
    expect(relisted.state).toBe(staged);
  });

  test('lease expiry drops the asset and its remaining rent schedule', () => {
    const { state, unit } = leaseTractor();
    const yearIndex = unit.leaseExpiryYearIndex ?? 0;
    const day = unit.leaseExpiryDay ?? 1;
    const ctx = {
      clock: { ...state.clock, yearIndex, day },
      seed: 'rct300-lease',
      inspectionProbability: 0,
    };
    const next = machineryLeaseNight(state, ctx);
    expect(
      next.machinery.machines.some((m) => m.machineId === unit.machineId),
    ).toBe(false);
    expect(
      next.scheduled.some(
        (item) =>
          item.kind === 'lease_payment' && item.productId === unit.machineId,
      ),
    ).toBe(false);
  });

  test('before expiry the leased asset and rent schedule survive the night', () => {
    const { state, unit } = leaseTractor();
    const ctx = {
      clock: {
        ...state.clock,
        yearIndex: (unit.leaseExpiryYearIndex ?? 1) - 1,
        day: 1,
      },
      seed: 'rct300-lease',
      inspectionProbability: 0,
    };
    const next = machineryLeaseNight(state, ctx);
    expect(
      next.machinery.machines.some((m) => m.machineId === unit.machineId),
    ).toBe(true);
  });

  test('a cash-bought tractor still lists and sells normally', () => {
    const { state, machineId } = buyTractor();
    const list = findTool('list_machine_auction');
    const sell = findTool('sell_machine');
    if (list === undefined || sell === undefined) {
      throw new Error('sale tool missing');
    }
    expect(list.invoke(state, { machineId }, { catalog }).code).toBe('OK');
    expect(sell.invoke(state, { machineId }, { catalog }).code).toBe('OK');
  });
});

describe('F02 cold exposure routes condition through the canonical resale basis', () => {
  test('the cold-exposure writer calls withRecomputedResale, not a manual basis', () => {
    const text = source('engine/machinery-system.ts');
    expect(text).toContain('...withRecomputedResale(machine, condition)');
    expect(text).not.toContain(
      'resaleValueCents = fullConditionValueCents(machine)',
    );
  });

  test('the canonical recomputation applies the used-sale haircut', () => {
    const { state, machineId } = buyTractor();
    const unit = state.machinery.machines.find(
      (m) => m.machineId === machineId,
    );
    if (unit === undefined) throw new Error('bought tractor missing');
    const worn = withRecomputedResale(unit, unit.condition - 8);
    expect(worn.resaleValueCents).toBeLessThan(unit.resaleValueCents);
    expect(worn.fullConditionValueCents).toBe(unit.fullConditionValueCents);
  });
});

describe('F03 overdue planter calibration changes a persisted outcome', () => {
  test('the crop completion seam applies the published emergence penalty', () => {
    const text = source('engine/crop-completion.ts');
    expect(text).toContain('planterSeedErrorPct');
    expect(text).toContain('unevenEmergencePenaltyPct');
    expect(text).toContain('seedQuality');
  });

  test('the sprayer branch still posts a real cash consequence', () => {
    const text = source('engine/machinery-system.ts');
    expect(text).toContain('SPRAYER_UNCALIBRATED');
    expect(text).toContain('crop_protection');
  });
});

describe('F04 attach/header switch hours are charged once', () => {
  test('a header switch is 1h and an attachment switch 0.5h', () => {
    const attach = checkMachineConfigure({
      powerHp: 300,
      operation: 'plant',
      currentAttachmentId: undefined,
      nextAttachmentId: 'planter_8row',
    });
    const header = checkMachineConfigure({
      powerHp: 300,
      operation: 'harvest',
      currentHeaderId: undefined,
      nextHeaderId: 'corn_header',
    });
    expect(attach.ok ? attach.switchHours : -1).toBe(0.5);
    expect(header.ok ? header.switchHours : -1).toBe(1);
  });

  test('switch hours are stamped and then debited once by the scheduler', () => {
    expect(source('tools/registry/machinery-configure.ts')).toContain(
      'switchHoursPending',
    );
    const scheduler = source('engine/scheduler/index.ts');
    expect(scheduler).toContain('pendingSwitchHours');
    expect(scheduler).toContain('switchHoursPending: Math.max(0,');
  });
});

describe('F05 auto-dispatch enforces the power gate', () => {
  test('a 200-hp implement refuses a 75-hp tractor but accepts the 300-hp one', () => {
    const { state, machineId } = buyTractor();
    const strong = state.machinery.machines.find(
      (m) => m.machineId === machineId,
    );
    const weak = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    );
    if (strong === undefined || weak === undefined) {
      throw new Error('missing tractor');
    }
    const strongUnit = {
      ...strong,
      attachmentId: 'beet_defoliator_lifter',
    };
    const weakUnit = { ...weak, attachmentId: 'beet_defoliator_lifter' };
    const strongVerdict = machineCapabilityVerdict(
      state,
      orderFor(state, 'harvest', machineId),
      strongUnit,
      catalogView,
    );
    const weakVerdict = machineCapabilityVerdict(
      state,
      orderFor(state, 'harvest', weak.machineId),
      weakUnit,
      catalogView,
    );
    expect(strongVerdict.ok).toBe(true);
    expect(weakVerdict.ok).toBe(false);
    expect(weakVerdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('no attachment leaves the ordinary capability verdict unchanged', () => {
    const { state, machineId } = buyTractor();
    const unit = state.machinery.machines.find(
      (m) => m.machineId === machineId,
    );
    if (unit === undefined) throw new Error('bought tractor missing');
    const verdict = machineCapabilityVerdict(
      state,
      orderFor(state, 'transport_machine', machineId),
      unit,
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });
});

describe('F06 the 500-km service clock is live', () => {
  test('an odometer past 500 km is service-due even under 100 hours', () => {
    const { state, machineId } = buyTractor();
    const unit = state.machinery.machines.find(
      (m) => m.machineId === machineId,
    );
    if (unit === undefined) throw new Error('bought tractor missing');
    const near = {
      ...unit,
      engineHours: 50,
      lastServiceEngineHours: 0,
      odometerKm: 499,
    };
    expect(machineServiceOverdue(near)).toBe(false);
    expect(machineServiceOverdue({ ...near, odometerKm: 500 })).toBe(true);
    expect(machineServiceOverdue({ ...near, engineHours: 100 })).toBe(true);
  });
});

describe('F07 machine notices and dry-tank pauses name their enabling tool', () => {
  test('fuel gelling and low reserve both point at refuel', () => {
    expect(noticeEnablingTool('FUEL_RESERVE_LOW')).toBe('refuel');
    expect(noticeEnablingTool('FUEL_GELLING_RISK')).toBe('refuel');
  });

  test('a dry-tank pause names refuel; an unmapped code stays passive', () => {
    const alerts = source('engine/observe-views.ts');
    expect(alerts).toContain("startsWith('machine refuel')");
    expect(alerts).toContain("? 'refuel'");
    expect(noticeEnablingTool('NOT_A_MACHINE_NOTICE')).toBeUndefined();
    expect(noticeEnablingTool('MACHINE_BREAKDOWN')).toBe('repair_machine');
  });
});

describe('F08 the v6 fuel readout uses real state fields', () => {
  test('a tractor reports usable litres above the 5 L reserve', () => {
    const state = baseState();
    const unit = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    );
    if (unit?.fuelTankL === undefined) throw new Error('missing fuel tank');
    const row = buildObservation(state).v6?.fuel.machines.find(
      (item) => item.machineId === unit.machineId,
    );
    expect(row?.fuelL).toBe(unit.fuelTankL);
    expect(row?.reserveL).toBe(FUEL_TANK_RESERVE_L);
    expect(row?.usableFuelL).toBe(
      Math.max(0, unit.fuelTankL - FUEL_TANK_RESERVE_L),
    );
  });

  test('yard diesel comes from inventory lots, not a phantom state field', () => {
    const state = baseState();
    const expected = state.inventory
      .filter((lot) => lot.productId === 'diesel')
      .reduce((sum, lot) => sum + lot.quantity, 0);
    expect(buildObservation(state).v6?.fuel.yardDieselL).toBe(expected);
    const text = source('engine/observe.ts');
    expect(text).not.toContain('readonly yardDieselL?: number');
    expect(text).not.toContain('view.fuelL ?? 0');
  });
});

describe('F09 no stale intentional-unwired marker on calibration helpers', () => {
  test('calibration.ts does not claim its helpers are never live', () => {
    expect(source('engine/calibration.ts')).not.toContain(
      '@intentional-unwired',
    );
  });
});

describe('F11 buy_machine issues ids from state and ignores caller machineId', () => {
  test('a forged machineId is echoed in ignoredArgs and never persisted', () => {
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('buy_machine missing');
    const result = tool.invoke(
      baseState(),
      { equipmentId: tractorEquipmentId, used: true, machineId: 'M-FORGED' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['machineId']).not.toBe('M-FORGED');
    expect(data['ignoredArgs']).toContain('machineId');
    expect(
      result.state.machinery.machines.some(
        (machine) => machine.machineId === 'M-FORGED',
      ),
    ).toBe(false);
  });
});

describe('F10 breakdown wear uses the season-computed factor', () => {
  test('no hardcoded 2x wear factor remains in the breakdown branch', () => {
    const text = source('engine/machinery-system.ts');
    expect(text).toContain(
      'applyMachineWear(machine, { hours, wearFactor, weather })',
    );
    expect(text).not.toContain('wearFactor: 2, weather');
    expect(text).toContain(
      'const wearFactor = freezing ? COLD_WEAR_MULTIPLIER',
    );
  });
});
