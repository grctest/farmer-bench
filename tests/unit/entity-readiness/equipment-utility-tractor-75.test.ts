/** Acceptance regressions for the utility tractor 75 findings (UT75-001..013). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  planterSeedErrorPct,
  unevenEmergencePenaltyPct,
} from '../../../src/farmbench/engine/calibration.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  accumulateMachineOdometerKm,
  checkMachineConfigure,
  coldStartFailureRisk,
  FALLBACK_TRAVEL_SPEED_KMH,
  machineSaleQuoteCents,
  machineServiceOverdue,
  travelSpeedKphFor,
  withRecomputedResale,
} from '../../../src/farmbench/engine/machinery.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { capacityResourcesForState } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const tractorEquipmentId = 'utility_tractor_75';
const catalogView = { machines: catalog.equipment.machines };

/** Opening farm state. */
function baseState() {
  return buildStartingState(catalog);
}

/** Opening 75-hp tractor. */
function tractor(state: ReturnType<typeof baseState>) {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === tractorEquipmentId,
  );
  if (found === undefined) throw new Error('missing utility tractor');
  return found;
}

/** Minimal work order for a given operation. */
function orderFor(
  state: ReturnType<typeof baseState>,
  operation: WorkOrderState['operation'],
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id: 'WO-UT75',
    operation,
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
  });
  return activateWorkOrder(
    reserveWorkOrder(proposed, tractor(state).machineId, 'W-owner'),
    state.clock.ticks,
  );
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Source text for static regressions on observation-only fixes. */
function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
describe('UT75-001 work-order binding enforces capability and power', () => {
  test('a 75-hp tractor configured with a 75-hp planter binds to plant', () => {
    const state = baseState();
    const unit = { ...tractor(state), attachmentId: 'planter_8row' };
    const verdict = machineCapabilityVerdict(
      state,
      orderFor(state, 'plant'),
      unit,
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });

  test('the same tractor stamped with a 150-hp planter is refused', () => {
    const state = baseState();
    const unit = { ...tractor(state), attachmentId: 'planter_16row' };
    const verdict = machineCapabilityVerdict(
      state,
      orderFor(state, 'plant'),
      unit,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });
});

describe('UT75-002 cold-start risk is reported in the right direction', () => {
  test('winter diesel in a freeze has no risk; summer diesel has 25%', () => {
    expect(coldStartFailureRisk(true, true)).toBe(0);
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
    expect(coldStartFailureRisk(false, false)).toBe(0);
  });

  test('the status readout passes winterDiesel === true, not its inverse', () => {
    const text = source('tools/registry/machinery.ts');
    expect(text).toMatch(
      /coldStartFailureRisk\(\s*machine\.winterDiesel === true,\s*freezing,/,
    );
    expect(text).not.toContain(
      'coldStartFailureRisk(machine.winterDiesel !== true, freezing)',
    );
  });
});

describe('UT75-003 catalog travel speed is authoritative', () => {
  test('the tractor publishes 30 kph and unknown equipment takes the named fallback', () => {
    expect(travelSpeedKphFor(tractorEquipmentId, catalog.equipment)).toBe(30);
    expect(travelSpeedKphFor('not-in-catalog', catalog.equipment)).toBe(
      FALLBACK_TRAVEL_SPEED_KMH,
    );
    expect(travelSpeedKphFor(tractorEquipmentId, undefined)).toBe(
      FALLBACK_TRAVEL_SPEED_KMH,
    );
  });

  test('a 30 kph switch trip covers 15 km in the 0.5 h attach swap', () => {
    const check = checkMachineConfigure({
      powerHp: 75,
      operation: 'plant',
      currentAttachmentId: undefined,
      nextAttachmentId: 'planter_8row',
      switchTravelKmh: travelSpeedKphFor(tractorEquipmentId, catalog.equipment),
    });
    if (!check.ok) throw new Error('75-hp planter should configure');
    expect(check.switchHours).toBe(0.5);
    expect(check.switchKm).toBe(15);
  });
});

describe('UT75-004 switch hours are debited to a live order only', () => {
  test('configuring with a bound order stamps a bounded switch-hour debit', () => {
    const state = baseState();
    const unit = tractor(state);
    const staged = { ...state, workOrders: [orderFor(state, 'plant')] };
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    const result = tool.invoke(
      staged,
      { machineId: unit.machineId, attachmentId: 'planter_8row' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['switchHours']).toBe(0.5);
    expect(dataOf(result)['plannedOnly']).toBeUndefined();
    const bound = result.state.workOrders[0];
    expect(bound?.switchHoursPending).toBe(0.5);
  });

  test('a yard preview (no bound order) reports hours but debits none', () => {
    const state = baseState();
    const unit = tractor(state);
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    const result = tool.invoke(
      state,
      {
        machineId: unit.machineId,
        attachmentId: 'planter_8row',
        operation: 'plant',
      },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['plannedOnly']).toBe(true);
    expect(
      result.state.workOrders.every((o) => o.switchHoursPending === undefined),
    ).toBe(true);
  });
});

describe('UT75-005 both service intervals are live', () => {
  test('99 hours / 499 km service; 100 hours or 500 km are overdue', () => {
    const unit = tractor(baseState());
    const near = {
      ...unit,
      engineHours: 99,
      lastServiceEngineHours: 0,
      odometerKm: 499,
    };
    expect(machineServiceOverdue(near)).toBe(false);
    expect(machineServiceOverdue({ ...near, engineHours: 100 })).toBe(true);
    expect(machineServiceOverdue({ ...near, odometerKm: 500 })).toBe(true);
  });

  test('field hours accumulate odometer km in standard via the shared seam', () => {
    const unit = tractor(baseState());
    const moved = accumulateMachineOdometerKm({ ...unit, odometerKm: 0 }, 2);
    expect(moved.odometerKm).toBe(20);
    expect(accumulateMachineOdometerKm(unit, 0)).toBe(unit);
  });
});

describe('UT75-006 planter emergence error persists into the crop stand', () => {
  function standFor(planterCalibrated: boolean) {
    const state = baseState();
    const field = state.fields[0];
    const unit = tractor(state);
    if (field === undefined) throw new Error('missing field');
    const now = state.clock.yearIndex * 365 + state.clock.day;
    const stamped = {
      ...unit,
      calibrationDays: {
        ...(unit.calibrationDays ?? {}),
        ...(planterCalibrated ? { planter: now } : {}),
      },
    };
    const staged = {
      ...state,
      clock: { ...state.clock, day: 120 },
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === unit.machineId ? stamped : machine,
        ),
      },
    };
    const order: WorkOrderState = {
      ...orderFor(staged, 'plant'),
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
      },
    };
    return applyCropWorkOrderCompletion(staged, order, catalog.crops, {
      ...staged.clock,
      phase: 'afternoon',
    }).fields[0]?.cropStand;
  }

  test('an overdue planter lowers persisted stand quality vs a calibrated one', () => {
    const overdue = standFor(false);
    const calibrated = standFor(true);
    expect(overdue).toBeDefined();
    expect(calibrated).toBeDefined();
    expect(overdue?.seedQuality).toBeLessThan(calibrated?.seedQuality ?? 0);
    expect(overdue?.yieldPotentialPerAcre).toBeLessThan(
      calibrated?.yieldPotentialPerAcre ?? 0,
    );
    expect(
      unevenEmergencePenaltyPct(planterSeedErrorPct(true)),
    ).toBeGreaterThan(0);
  });
});

describe('UT75-007 a laid-up tractor is not bindable capacity', () => {
  test('lay-up removes the slot and returns MACHINE_LAID_UP at binding', () => {
    const state = baseState();
    const unit = tractor(state);
    const laid = {
      ...unit,
      laidUp: true,
      layUpYearIndex: state.clock.yearIndex,
    };
    const staged = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === unit.machineId ? laid : machine,
        ),
      },
    };
    expect(capacityResourcesForState(staged).machines).toBe(
      capacityResourcesForState(state).machines - 1,
    );
    expect(capacityResourcesForState(state).machines).toBeGreaterThan(1);
    const verdict = machineCapabilityVerdict(
      staged,
      orderFor(staged, 'plant'),
      laid,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('MACHINE_LAID_UP');
  });

  test('a prior-year lay-up does not leave a phantom slot', () => {
    const state = baseState();
    const unit = tractor(state);
    const laid = {
      ...unit,
      laidUp: true,
      layUpYearIndex: state.clock.yearIndex - 1,
    };
    const staged = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === unit.machineId ? laid : machine,
        ),
      },
    };
    expect(capacityResourcesForState(staged).machines).toBe(
      capacityResourcesForState(state).machines,
    );
  });
});

describe('UT75-008 machine notices name their enabling tool', () => {
  test('actionable machine codes resolve to registered tools', () => {
    expect(noticeEnablingTool('FUEL_RESERVE_LOW')).toBe('refuel');
    expect(noticeEnablingTool('PLANTER_UNCALIBRATED')).toBe(
      'calibrate_equipment',
    );
    expect(noticeEnablingTool('SALE_REQUIRES_LIEN_RELEASE')).toBe(
      'release_lien',
    );
    expect(noticeEnablingTool('NEEDS_RELIST')).toBe('relist_machine_auction');
    expect(noticeEnablingTool('MACHINE_DELIVERED')).toBe(
      'get_machinery_status',
    );
  });

  test('an unmapped code stays passive with no phantom tool', () => {
    expect(noticeEnablingTool('NOT_A_MACHINE_NOTICE')).toBeUndefined();
  });
});

describe('UT75-010 used purchases mint the engine resale basis', () => {
  test('a used tractor mints saleQuote === resale with the haircut applied', () => {
    const state = baseState();
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('buy_machine missing');
    const result = tool.invoke(
      state,
      { equipmentId: tractorEquipmentId, used: true },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const mintedId = String(dataOf(result)['machineId']);
    const minted = result.state.machinery.machines.find(
      (machine) => machine.machineId === mintedId,
    );
    expect(minted).toBeDefined();
    if (minted === undefined) return;
    expect(minted.resaleValueCents).toBe(
      machineSaleQuoteCents(minted, state.clock),
    );
    expect(minted.resaleValueCents).toBeLessThan(852_600);
  });

  test('a new tractor keeps full purchase-value resale', () => {
    const state = baseState();
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('buy_machine missing');
    const result = tool.invoke(
      state,
      { equipmentId: tractorEquipmentId },
      {
        catalog,
      },
    );
    expect(result.code).toBe('OK');
    const mintedId = String(dataOf(result)['machineId']);
    const minted = result.state.machinery.machines.find(
      (machine) => machine.machineId === mintedId,
    );
    expect(minted?.resaleValueCents).toBe(2_800_000);
  });
});

describe('UT75-011 lay_up_machine accepts the machine_id alias', () => {
  test('snake_case reaches the handler and posts once', () => {
    const state = baseState();
    const unit = tractor(state);
    const tool = findTool('lay_up_machine');
    if (tool === undefined) throw new Error('lay_up_machine missing');
    const result = tool.invoke(
      state,
      { machine_id: unit.machineId },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(
      result.state.machinery.machines.find(
        (m) => m.machineId === unit.machineId,
      )?.laidUp,
    ).toBe(true);
    const again = tool.invoke(
      result.state,
      { machine_id: unit.machineId },
      { catalog },
    );
    expect(again.code).toBe('ALREADY_LAID_UP');
  });

  test('an unknown machine id is rejected without posting', () => {
    const state = baseState();
    const tool = findTool('lay_up_machine');
    if (tool === undefined) throw new Error('lay_up_machine missing');
    const result = tool.invoke(state, { machine_id: 'M-NOPE' }, { catalog });
    expect(result.code).toBe('UNKNOWN_MACHINE');
    expect(result.state).toBe(state);
  });
});

describe('UT75-012 condition writes route through the canonical helper', () => {
  test('withRecomputedResale keeps resale consistent with the full-condition basis', () => {
    const unit = tractor(baseState());
    const written = withRecomputedResale(unit, unit.condition - 5);
    expect(written.resaleValueCents).toBeLessThan(unit.resaleValueCents);
    expect(written.fullConditionValueCents).toBe(unit.fullConditionValueCents);
  });

  test('cold exposure and breakdown use the shared write/computed wear factor', () => {
    const text = source('engine/machinery-system.ts');
    expect(text).toContain('...withRecomputedResale(machine, condition)');
    expect(text).not.toContain('wearFactor: 2, weather');
    expect(text).toContain('{ hours, wearFactor, weather }');
  });
});

describe('UT75-013 no stale intentional-unwired marker', () => {
  test('calibration.ts no longer claims its helpers are never live', () => {
    expect(source('engine/calibration.ts')).not.toContain(
      '@intentional-unwired',
    );
  });
});
