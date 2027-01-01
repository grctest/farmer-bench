/** Acceptance regressions for the row-crop tractor 150 findings (RC150-001..014). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { leaseMachineCostCents } from '../../../src/farmbench/engine/equipment-acquisition.ts';
import {
  accumulateMachineOdometerKm,
  checkMachineConfigure,
  coldStartFailureRisk,
  dealerRepairQuoteCents,
  FALLBACK_TRAVEL_SPEED_KMH,
  machineSaleQuoteCents,
  machineServiceOverdue,
  realisticResaleValueCents,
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
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-row-crop-tractor-150]]
const catalog = await loadCatalogBundle();
const tractorEquipmentId = 'row_crop_tractor_150';
const catalogView = { machines: catalog.equipment.machines };

/** Opening farm state with the T2 operator stamp required to acquire the 150-hp tractor. */
function baseState(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    machinery: { ...state.machinery, operatorQualifiedTiers: ['T2'] },
  };
}

/** Opening 150-hp tractor. */
function tractor(state: ReturnType<typeof baseState>) {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === tractorEquipmentId,
  );
  if (found === undefined) throw new Error('missing row-crop tractor 150');
  return found;
}

/** Drops an equipment row so an acquisition of it is not a duplicate. */
function withoutEquipment(
  state: ReturnType<typeof baseState>,
  equipmentId: string,
) {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.filter(
        (machine) => machine.equipmentId !== equipmentId,
      ),
    },
  };
}

/** Adds an owned, delivered implement row for attachment binds. */
function withOwnedEquipment(
  state: ReturnType<typeof baseState>,
  equipmentId: string,
) {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [
        ...state.machinery.machines,
        {
          machineId: `M-${equipmentId}`,
          equipmentId,
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          resaleValueCents: 100_000,
          fullConditionValueCents: 100_000,
        } as never,
      ],
    },
  };
}

/** Minimal bound work order for a given operation. */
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
    id: 'WO-RC150',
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

/** Source text for static regressions on wiring-only fixes. */
function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

describe('RC150-001 work-order binding enforces per-machine power and capability', () => {
  test('a 150-hp tractor with a 150-hp planter binds a plant order', () => {
    const state = baseState();
    const unit = { ...tractor(state), attachmentId: 'planter_16row' };
    const verdict = machineCapabilityVerdict(
      state,
      orderFor(state, 'plant'),
      unit,
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });

  test('a 200-hp implement never binds to the bare 150-hp tractor', () => {
    const state = baseState();
    const unit = { ...tractor(state), attachmentId: 'beet_defoliator_lifter' };
    const order: WorkOrderState = {
      ...orderFor(state, 'harvest'),
      effectData: { kind: 'harvest_crop', cropId: 'sugar_beet' },
    };
    const overTier = machineCapabilityVerdict(state, order, unit, catalogView);
    expect(overTier.ok).toBe(false);
    expect(overTier.code).toBe('IMPLEMENT_INCOMPATIBLE');

    const bare = machineCapabilityVerdict(
      state,
      order,
      tractor(state),
      catalogView,
    );
    expect(bare.ok).toBe(false);
    expect(bare.code).toBe('CROP_SCOPE_MISMATCH');
  });
});

describe('RC150-002 cold-start risk is reported in the correct direction', () => {
  test('winter diesel in a freeze has no risk; summer diesel has 25%', () => {
    expect(coldStartFailureRisk(true, true)).toBe(0);
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
    expect(coldStartFailureRisk(false, false)).toBe(0);
  });

  test('status passes winterDiesel === true rather than its inverse', () => {
    const text = source('tools/registry/machinery.ts');
    expect(text).toMatch(
      /coldStartFailureRisk\(\s*machine\.winterDiesel === true,\s*freezing,\s*\)/,
    );
    expect(text).not.toMatch(
      /coldStartFailureRisk\(\s*machine\.winterDiesel !== true,/,
    );
  });
});

describe('RC150-003 the catalog travel speed is authoritative', () => {
  test('the tractor publishes 30 kph; unknown/missing catalog takes the named fallback', () => {
    expect(travelSpeedKphFor(tractorEquipmentId, catalog.equipment)).toBe(30);
    expect(travelSpeedKphFor('not-in-catalog', catalog.equipment)).toBe(
      FALLBACK_TRAVEL_SPEED_KMH,
    );
    expect(travelSpeedKphFor(tractorEquipmentId, undefined)).toBe(
      FALLBACK_TRAVEL_SPEED_KMH,
    );
  });

  test('the 30 kph rating shortens the switch trip vs the 8 kph fallback', () => {
    const check = checkMachineConfigure({
      powerHp: 150,
      operation: 'plant',
      currentAttachmentId: undefined,
      nextAttachmentId: 'planter_16row',
      switchTravelKmh: travelSpeedKphFor(tractorEquipmentId, catalog.equipment),
    });
    const fallback = checkMachineConfigure({
      powerHp: 150,
      operation: 'plant',
      currentAttachmentId: undefined,
      nextAttachmentId: 'planter_16row',
      switchTravelKmh: FALLBACK_TRAVEL_SPEED_KMH,
    });
    if (!check.ok || !fallback.ok) throw new Error('planter should configure');
    expect(check.switchHours).toBe(0.5);
    expect(check.switchKm).toBe(15);
    expect(fallback.switchKm).toBe(4);
  });
});

describe('RC150-004 planter calibration error persists into the crop stand', () => {
  function standFor(planterCalibrated: boolean) {
    const state = baseState();
    const field = state.fields[0];
    const unit = tractor(state);
    if (field === undefined) throw new Error('missing field');
    const now = state.clock.yearIndex * 365 + state.clock.day;
    const stamped = {
      ...unit,
      attachmentId: 'planter_16row',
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

  test('an overdue planter lowers stand quality vs a calibrated one', () => {
    const overdue = standFor(false);
    const calibrated = standFor(true);
    expect(overdue).toBeDefined();
    expect(calibrated).toBeDefined();
    expect(overdue?.seedQuality).toBeLessThan(calibrated?.seedQuality ?? 0);
    expect(overdue?.yieldPotentialPerAcre).toBeLessThan(
      calibrated?.yieldPotentialPerAcre ?? 0,
    );
  });

  test('a plant order with no bound machine keeps base quality', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order: WorkOrderState = {
      ...orderFor(state, 'plant'),
      machineId: null,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
      },
    };
    const stand = applyCropWorkOrderCompletion(state, order, catalog.crops, {
      ...state.clock,
      phase: 'afternoon',
    }).fields[0]?.cropStand;
    expect(stand).toBeDefined();
    expect(stand?.seedQuality ?? 0).toBeGreaterThan(0);
  });
});

describe('RC150-005 both service intervals are live in standard', () => {
  test('99 hours / 499 km pass; 100 hours or 500 km are overdue', () => {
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

  test('a fresh machine is not spuriously grounded; field hours accumulate km', () => {
    const unit = tractor(baseState());
    const fresh = {
      ...unit,
      engineHours: 0,
      lastServiceEngineHours: 0,
      odometerKm: 0,
    };
    expect(machineServiceOverdue(fresh)).toBe(false);
    const moved = accumulateMachineOdometerKm(fresh, 2);
    expect(moved.odometerKm).toBe(20);
    expect(accumulateMachineOdometerKm(fresh, 0)).toBe(fresh);
  });
});

describe('RC150-006 a laid-up tractor is not bindable capacity', () => {
  function laidState(yearIndex: number) {
    const state = baseState();
    const unit = tractor(state);
    const laid = { ...unit, laidUp: true, layUpYearIndex: yearIndex };
    return {
      state,
      staged: {
        ...state,
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === unit.machineId ? laid : machine,
          ),
        },
      },
      laid,
    };
  }

  test('this-year lay-up removes the slot and returns MACHINE_LAID_UP', () => {
    const state = baseState();
    const { staged, laid } = laidState(state.clock.yearIndex);
    expect(capacityResourcesForState(staged).machines).toBe(
      capacityResourcesForState(state).machines - 1,
    );
    const verdict = machineCapabilityVerdict(
      staged,
      orderFor(staged, 'plant'),
      laid,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('MACHINE_LAID_UP');
  });

  test('a prior-year lay-up leaves no phantom slot', () => {
    const state = baseState();
    const prior = laidState(state.clock.yearIndex - 1);
    expect(capacityResourcesForState(prior.staged).machines).toBe(
      capacityResourcesForState(state).machines,
    );
  });
});

describe('RC150-007 machine notices name registered enabling tools', () => {
  test('actionable tractor codes resolve to registered tools', () => {
    expect(noticeEnablingTool('FUEL_RESERVE_LOW')).toBe('refuel');
    expect(noticeEnablingTool('MACHINE_COLD_EXPOSURE')).toBe('lay_up_machine');
    expect(noticeEnablingTool('SPRAYER_UNCALIBRATED')).toBe(
      'calibrate_equipment',
    );
    expect(noticeEnablingTool('PLANTER_UNCALIBRATED')).toBe(
      'calibrate_equipment',
    );
    expect(noticeEnablingTool('TYRES_UNCALIBRATED')).toBe(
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

describe('RC150-008 contractor capacity does not wear or fuel an owned tractor', () => {
  test('a recorded-only contractor hire leaves every machine unchanged', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('hire_contractor missing');
    const result = tool.invoke(
      state,
      { service: 'baling', fieldId: field.id },
      { catalog },
    );
    if (result.code === 'CONTRACTOR_UNAVAILABLE') return;
    expect(result.code).toBe('OK');
    expect(dataOf(result)['recordedOnly']).toBe(true);
    expect(result.state.machinery.machines).toEqual(state.machinery.machines);
  });

  test('trucking without a grain lot is refused before any machine is touched', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('hire_contractor missing');
    const result = tool.invoke(
      state,
      { service: 'trucking', fieldId: field.id },
      { catalog },
    );
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(dataOf(result)['enablingTool']).toBe('schedule_delivery');
    expect(result.state).toBe(state);
  });

  test('the contractor path has no phantom wear/fuel writer', () => {
    const text = source('tools/registry/machinery/hire-contractor.ts');
    expect(text).not.toContain('applyMachineWear(');
    expect(text).not.toContain('machineFuelBurnL(');
    expect(text).toContain('Crew-days substitute for owned kit');
  });
});

describe('RC150-009 used purchases mint the engine sale-quote basis', () => {
  test('a used tractor mints saleQuote === resale with the haircut applied', () => {
    const state = withoutEquipment(baseState(), tractorEquipmentId);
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
    expect(minted.resaleValueCents).toBeLessThan(3_675_000 * 0.58);
  });

  test('a new tractor keeps full purchase-value resale', () => {
    const state = withoutEquipment(baseState(), tractorEquipmentId);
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
    expect(minted?.resaleValueCents).toBe(7_000_000);
  });
});

describe('RC150-010 leased tractors are stamped, unlistable and fairly priced to repair', () => {
  function lease() {
    const state = withoutEquipment(baseState(), tractorEquipmentId);
    const tool = findTool('lease_machine');
    if (tool === undefined) throw new Error('lease_machine missing');
    const result = tool.invoke(
      state,
      { equipmentId: tractorEquipmentId, machineId: 'M-RC150-LEASED' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const leaseId = String(dataOf(result)['machineId']);
    const unit = result.state.machinery.machines.find(
      (machine) => machine.machineId === leaseId,
    );
    if (unit === undefined) throw new Error('leased machine was not minted');
    return { state: result.state, unit };
  }

  test('lease mints leased:true, a lease-derived repair basis and zero NAV', () => {
    const { unit } = lease();
    const expectedBasis = leaseMachineCostCents(157_500, 12);
    expect(unit.leased).toBe(true);
    expect(unit.fullConditionValueCents).toBe(expectedBasis);
    expect(unit.resaleValueCents).toBe(0);
    expect(dealerRepairQuoteCents(unit, 10, false)).toBeGreaterThan(1);
    expect(machineSaleQuoteCents(unit)).toBe(0);
    expect(withRecomputedResale(unit, 80).resaleValueCents).toBe(0);
    expect(realisticResaleValueCents(unit, 100)).toBe(0);
  });

  test('a leased tractor cannot be auctioned; an owned one still lists', () => {
    const { state, unit } = lease();
    const tool = findTool('list_machine_auction');
    if (tool === undefined) throw new Error('list_machine_auction missing');
    const refused = tool.invoke(
      state,
      { machineId: unit.machineId },
      { catalog },
    );
    expect(refused.code).toBe('LEASED_MACHINE');
    expect(refused.state).toBe(state);
    const owned = state.machinery.machines.find(
      (candidate) => candidate.leased !== true,
    );
    if (owned === undefined) throw new Error('missing owned machine');
    const listed = tool.invoke(
      state,
      { machineId: owned.machineId },
      { catalog },
    );
    expect(listed.code).toBe('OK');
    expect(dataOf(listed)['listing']).toBeDefined();
  });

  test('an owned tractor keeps its opening-value basis', () => {
    const unit = tractor(baseState());
    expect(unit.leased).not.toBe(true);
    expect(unit.fullConditionValueCents ?? 0).toBeGreaterThan(0);
    expect(unit.resaleValueCents).toBeGreaterThan(0);
    expect(unit.fullConditionValueCents).not.toBe(
      leaseMachineCostCents(157_500, 12),
    );
  });
});

describe('RC150-011 switch hours are debited only to a live order', () => {
  test('an attachment swap on a bound order stamps a 0.5 h pending debit', () => {
    const state = baseState();
    const unit = tractor(state);
    const staged = withOwnedEquipment(
      { ...state, workOrders: [orderFor(state, 'plant')] },
      'planter_16row',
    );
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    const result = tool.invoke(
      staged,
      { machineId: unit.machineId, attachmentId: 'planter_16row' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['switchHours']).toBe(0.5);
    expect(result.state.workOrders[0]?.switchHoursPending).toBe(0.5);
  });

  test('a yard preview changes no order hours; a no-op swap costs nothing', () => {
    const state = withOwnedEquipment(baseState(), 'planter_16row');
    const unit = tractor(state);
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    const preview = tool.invoke(
      state,
      {
        machineId: unit.machineId,
        attachmentId: 'planter_16row',
        operation: 'plant',
      },
      { catalog },
    );
    expect(preview.code).toBe('OK');
    expect(dataOf(preview)['plannedOnly']).toBe(true);
    expect(
      preview.state.workOrders.every((o) => o.switchHoursPending === undefined),
    ).toBe(true);
    const noop = checkMachineConfigure({
      powerHp: 150,
      currentAttachmentId: 'planter_16row',
      nextAttachmentId: 'planter_16row',
      switchTravelKmh: 30,
    });
    if (!noop.ok) throw new Error('no-op configure should succeed');
    expect(noop.switchHours).toBe(0);
    expect(noop.switchKm).toBe(0);
  });
});

describe('RC150-012 lay_up_machine accepts the machine_id alias', () => {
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

describe('RC150-013 condition writes use the canonical resale helper and computed wear', () => {
  test('a condition write lowers resale but preserves the basis', () => {
    const unit = tractor(baseState());
    const written = withRecomputedResale(unit, unit.condition - 5);
    expect(written.resaleValueCents).toBeLessThan(unit.resaleValueCents);
    expect(written.fullConditionValueCents).toBe(unit.fullConditionValueCents);
  });

  test('cold exposure writes through the helper and breakdown uses the computed factor', () => {
    const text = source('engine/machinery-system.ts');
    expect(text).toContain('...withRecomputedResale(machine, condition)');
    expect(text).not.toContain('wearFactor: 2, weather');
    expect(text).toContain('{ hours, wearFactor, weather }');
  });
});

describe('RC150-014 no stale intentional-unwired marker on live calibration helpers', () => {
  test('calibration.ts no longer claims its helpers are never live', () => {
    expect(source('engine/calibration.ts')).not.toContain(
      '@intentional-unwired',
    );
  });

  test('genuinely unwired modules keep their marker', () => {
    expect(source('engine/commands.ts')).toContain('@intentional-unwired');
  });
});
