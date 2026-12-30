import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { structuresWearNight } from '../../../src/farmbench/engine/finance/structure-wear-night.ts';
import {
  applyFloodAssetExposure,
  applyStructureWeatherDamage,
  barnCapacityLossHead,
  protectAssetsFromFlood,
  SANDBAGGING_COST_CENTS,
  STRUCTURE_BUILD_SPECS,
  STRUCTURE_FAILED_CONDITION_PCT,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  applyStructureConditionWrite,
  assetFullConditionValueCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { capacityResourcesForState } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-barn-and-machine-shed]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool missing`);
  return tool.invoke(state, args, {
    catalog,
    seed: 'barn-machine-shed-test',
  });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function withStructure(
  state: FarmState,
  id: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    structures: state.structures.map((structure) =>
      structure.id === id
        ? ({ ...structure, ...patch } as FarmState['structures'][number])
        : structure,
    ),
  };
}

function structureOf(state: FarmState, id: string) {
  const found = state.structures.find((structure) => structure.id === id);
  if (found === undefined) throw new Error(`missing structure ${id}`);
  return found;
}

function withHerdHead(state: FarmState, head: number): FarmState {
  const herd = state.livestock[0];
  if (herd === undefined) throw new Error('missing opening herd');
  const { housingId: _housingId, ...withoutHousing } = herd;
  void _housingId;
  return {
    ...state,
    livestock: [{ ...withoutHousing, head }],
  };
}

function withMachine(
  state: FarmState,
  machineId: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === machineId
          ? ({
              ...machine,
              ...patch,
            } as FarmState['machinery']['machines'][number])
          : machine,
      ),
    },
  };
}

function clearHousingId(state: FarmState): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) => {
      const { housingId: _housingId, ...rest } = herd;
      void _housingId;
      return rest;
    }),
  };
}

function withCash(state: FarmState, cashCents: number): FarmState {
  return { ...state, finance: { ...state.finance, cashCents } };
}

function withLoader(state: FarmState): FarmState {
  const template = state.machinery.machines[0];
  if (template === undefined) throw new Error('missing machine template');
  const loader: MachineState = {
    ...template,
    machineId: 'M-BMS-LOADER',
    equipmentId: 'skid_loader',
    condition: 100,
    outOfService: false,
  };
  return {
    ...state,
    machinery: { machines: [...state.machinery.machines, loader] },
  };
}

function repairable(state: FarmState, structureId: string): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const order = createWorkOrder({
    id: `WO-CONSTRUCT-${structureId}`,
    operation: 'construct',
    fieldId: field.id,
    acres: 1,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
    effectData: {
      kind: 'construct_structure',
      structureId,
      conditionGain: 20,
    },
  });
  const seeded = withLoader(state);
  return {
    ...withStructure(seeded, structureId, {
      constructReady: true,
      lastConstructWorkOrderId: order.id,
      lastConstructMachineId: 'M-BMS-LOADER',
    }),
    workOrders: [...seeded.workOrders, { ...order, status: 'complete' }],
  };
}

function withFailedInfrastructureBarn(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        assets: [
          {
            id: 'barn-infra',
            kind: 'barn',
            conditionPct: 10,
            dueDay: 200,
            repairCostCents: 100_000,
            failed: true,
            failedYearIndex: state.clock.yearIndex,
            failedDay: state.clock.day,
          },
        ],
      },
    },
  };
}

describe('BMS-01 barn services follow structure condition', () => {
  test('positive: a sound barn houses the full head count', () => {
    let state = withHerdHead(base(), 25);
    const created = invoke('create_housing', state, {
      housingId: 'HSG-BARN',
      kind: 'confinement',
      capacityHead: 25,
    });
    expect(created.code).toBe('OK');
    state = created.state;
    const moved = invoke('move_herd', state, {
      herdId: 'H-001',
      housingId: 'HSG-BARN',
    });
    expect(moved.code).toBe('OK');
  });

  test('positive: a storm-failed barn removes 20 head of capacity', () => {
    let state = withHerdHead(base(), 25);
    state = invoke('create_housing', state, {
      housingId: 'HSG-BARN',
      kind: 'confinement',
      capacityHead: 25,
    }).state;
    const firstStorm = applyStructureWeatherDamage(state, {
      eventId: 'derecho',
      severity: 1,
      structureIds: ['barn'],
      clock: state.clock,
    }).state;
    expect(barnCapacityLossHead(firstStorm)).toBe(0);
    const stormed = applyStructureWeatherDamage(firstStorm, {
      eventId: 'blizzard',
      severity: 1,
      structureIds: ['barn'],
      clock: state.clock,
    }).state;
    expect(barnCapacityLossHead(stormed)).toBe(1);
    const moved = invoke('move_herd', stormed, {
      herdId: 'H-001',
      housingId: 'HSG-BARN',
    });
    expect(moved.code).toBe('HOUSING_FULL');
    const data = dataOf(moved);
    expect(data['failedBarns'] as number).toBeGreaterThanOrEqual(1);
    expect(data['capacityHead']).toBeLessThanOrEqual(5);
    expect(data['nominalCapacityHead']).toBe(25);
  });

  test('negative: infrastructure-only failure still applies the 20-head loss once', () => {
    let state = withFailedInfrastructureBarn(withHerdHead(base(), 25));
    state = invoke('create_housing', state, {
      housingId: 'HSG-BARN',
      kind: 'confinement',
      capacityHead: 25,
    }).state;
    const moved = invoke('move_herd', state, {
      herdId: 'H-001',
      housingId: 'HSG-BARN',
    });
    expect(moved.code).toBe('HOUSING_FULL');
    expect(dataOf(moved)['failedBarns']).toBe(1);
    const both = withFailedInfrastructureBarn(
      withStructure(state, 'barn', { condition: 0 }),
    );
    expect(
      dataOf(
        invoke('move_herd', both, {
          herdId: 'H-001',
          housingId: 'HSG-BARN',
        }),
      )['failedBarns'],
    ).toBe(1);
  });

  test('negative: a failed barn refuses a new housing entry', () => {
    const failed = withStructure(base(), 'barn', { condition: 0 });
    const created = invoke('create_housing', failed, {
      housingId: 'HSG-NEW',
      kind: 'confinement',
      capacityHead: 25,
    });
    expect(created.code).toBe('HOUSING_FULL');
    expect(dataOf(created)['enablingTool']).toBe('repair_structure');
  });
});

describe('BMS-02 structure repair prices from the stable basis', () => {
  function damagedBarn(): FarmState {
    const opening = base();
    const patched = withStructure(opening, 'barn', {
      condition: 30,
      resaleValueCents: 750_000,
      fullResaleValueCents: 2_500_000,
    });
    return withCash(repairable(patched, 'barn'), 5_000_000);
  }

  test('positive: a repair charges the full basis and keeps NAV neutral', () => {
    const state = damagedBarn();
    const before = structureOf(state, 'barn').resaleValueCents;
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const result = invoke('repair_structure', state, {
      structureId: 'barn',
      conditionGain: 25,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['costCents']).toBe(625_000);
    const after = structureOf(result.state, 'barn');
    expect(after.condition).toBe(55);
    expect(after.resaleValueCents).toBe(1_375_000);
    expect(
      after.resaleValueCents -
        before -
        (cashBefore - accountBalanceCents(result.state.ledger, 'cash')),
    ).toBe(0);
  });

  test('negative: stepwise and single repairs pay the same per-point price', () => {
    const single = invoke('repair_structure', damagedBarn(), {
      structureId: 'barn',
      conditionGain: 10,
    });
    const stepped = invoke('repair_structure', damagedBarn(), {
      structureId: 'barn',
      conditionGain: 1,
    });
    expect(single.code).toBe('OK');
    expect(stepped.code).toBe('OK');
    expect(dataOf(single)['costCents']).toBe(
      (dataOf(stepped)['costCents'] as number) * 10,
    );
    const fullyRepaired = withStructure(damagedBarn(), 'barn', {
      condition: 100,
      resaleValueCents: 2_500_000,
      constructReady: true,
    });
    const again = invoke('repair_structure', fullyRepaired, {
      structureId: 'barn',
      conditionGain: 1,
    });
    expect(again.code).toBe('STRUCTURE_AT_FULL_CONDITION');
  });
});

describe('BMS-03 covered storage belongs to a shed', () => {
  const machineId = 'utility_tractor_75';

  function laidState(state: FarmState): FarmState {
    return withMachine(state, machineId, {
      equipmentId: 'utility_tractor_75',
      condition: 80,
      outOfService: false,
    });
  }

  test('positive: lay-up stamps the shed and consumes floor area', () => {
    const state = laidState(withCash(base(), 100_000));
    const result = invoke('lay_up_machine', state, { machineId });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['structureId']).toBe('machine_shed');
    const machine = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    expect(machine?.layUpStructureId).toBe('machine_shed');
    expect(machine?.laidUp).toBe(true);
    expect(accountBalanceCents(result.state.ledger, 'cash')).toBe(
      accountBalanceCents(state.ledger, 'cash') - 8_500,
    );
  });

  test('negative: no shed or a failed shed denies lay-up without a charge', () => {
    const noShed = laidState(
      withCash(
        {
          ...base(),
          structures: base().structures.filter(
            (s) => s.capacityUnit !== 'sq_ft',
          ),
        },
        100_000,
      ),
    );
    const missing = invoke('lay_up_machine', noShed, { machineId });
    expect(missing.code).toBe('NO_COVERED_STORAGE');
    expect(missing.state.finance.cashCents).toBe(noShed.finance.cashCents);
    const failed = laidState(
      withCash(
        {
          ...base(),
          structures: base().structures.map((s) =>
            s.capacityUnit === 'sq_ft' ? { ...s, condition: 0 } : s,
          ),
        },
        100_000,
      ),
    );
    expect(invoke('lay_up_machine', failed, { machineId }).code).toBe(
      'SHED_FAILED',
    );
  });

  test('positive: a differently named sq_ft shed provides covered storage', () => {
    const baseState = laidState(withCash(base(), 100_000));
    const shed = baseState.structures.find(
      (structure) => structure.id === 'machine_shed',
    );
    if (shed === undefined) throw new Error('missing machine shed');
    const altShed = {
      ...baseState,
      structures: [
        ...baseState.structures.filter(
          (structure) => structure.capacityUnit !== 'sq_ft',
        ),
        { ...shed, id: 'west_shed' },
      ],
    };
    const result = invoke('lay_up_machine', altShed, {
      machineId,
      structureId: 'west_shed',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['structureId']).toBe('west_shed');
  });
});

describe('BMS-04 flood protection is validated, priced and bounded', () => {
  function flooded(state: FarmState): FarmState {
    return {
      ...state,
      events: [
        {
          id: 'EV-FLOOD-1',
          eventId: 'flood',
          name: 'Flood',
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: 'night',
          startTick: state.clock.ticks,
          expiresAtTick: state.clock.ticks + 12,
          severity: 'high',
          affectedSystems: ['structures'],
        },
      ],
    };
  }

  test('positive: protection stops the flood and expires after one exposure', () => {
    const state = flooded(base());
    const protectedState = invoke('protect_flood_assets', state, {
      assetId: 'barn',
    });
    expect(protectedState.code).toBe('OK');
    expect(dataOf(protectedState)['protectedStructureIds']).toEqual(['barn']);
    const firstNight = applyFloodAssetExposure(
      protectedState.state,
      state.clock,
      1,
      'EV-FLOOD-1',
    );
    expect(firstNight.damagedIds).not.toContain('barn');
    expect(
      structureOf(firstNight.state, 'barn').floodProtected,
    ).toBeUndefined();
    const secondNight = applyFloodAssetExposure(
      firstNight.state,
      state.clock,
      1,
      'EV-FLOOD-1',
    );
    expect(structureOf(secondNight.state, 'barn').condition).toBeLessThan(
      structureOf(firstNight.state, 'barn').condition,
    );
  });

  test('negative: unknown ids and unfunded no-flood calls are rejected', () => {
    const state = base();
    const unknown = invoke('protect_flood_assets', state, {
      assetId: 'not-a-real-asset',
    });
    expect(unknown.code).toBe('UNKNOWN_ASSET');
    expect(unknown.state).toBe(state);
    const noFlood = invoke('protect_flood_assets', state, { assetId: 'barn' });
    expect(noFlood.code).toBe('NO_FLOOD');
    expect(noFlood.state).toBe(state);
    const paid = invoke('protect_flood_assets', state, {
      assetId: 'barn',
      payForSandbags: true,
    });
    expect(paid.code).toBe('OK');
    expect(dataOf(paid)['sandbaggingCostCents']).toBe(SANDBAGGING_COST_CENTS);
    expect(paid.state.finance.cashCents).toBe(
      state.finance.cashCents - SANDBAGGING_COST_CENTS,
    );
  });
});

describe('BMS-05 laid-up machines leave the field', () => {
  test('positive: draw-out restores slots without changing condition', () => {
    const opening = base();
    const machine = opening.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const laid = withMachine(opening, machine.machineId, {
      laidUp: true,
      layUpRequested: false,
      layUpYearIndex: opening.clock.yearIndex,
      layUpStructureId: 'machine_shed',
    });
    const beforeSlots = capacityResourcesForState(laid).machines;
    const drawn = invoke('draw_machine_from_layup', laid, {
      machineId: machine.machineId,
    });
    expect(drawn.code).toBe('OK');
    const restored = drawn.state.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(restored?.laidUp).toBeUndefined();
    expect(restored?.layUpStructureId).toBeUndefined();
    expect(restored?.condition).toBe(machine.condition);
    expect(capacityResourcesForState(drawn.state).machines).toBeGreaterThan(
      beforeSlots,
    );
    const order = createWorkOrder({
      id: 'WO-TEST',
      operation: 'harvest',
      fieldId: opening.fields[0]?.id ?? 'F-001',
      acres: 1,
      plan: planOperation(
        { acres: 1, widthM: 6, lengthM: 6 },
        { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
      ),
      priority: 0,
      createdTick: opening.clock.ticks,
    });
    expect(
      machineCapabilityVerdict(laid, order, {
        ...machine,
        laidUp: true,
        layUpYearIndex: opening.clock.yearIndex,
      }).code,
    ).toBe('MACHINE_LAID_UP');
  });

  test('negative: repeat lay-up and draw-out are rejected non-destructively', () => {
    const opening = withCash(base(), 100_000);
    const machineId = opening.machinery.machines[0]?.machineId ?? '';
    const laid = invoke('lay_up_machine', opening, { machineId });
    expect(laid.code).toBe('OK');
    const repeated = invoke('lay_up_machine', laid.state, { machineId });
    expect(repeated.code).toBe('ALREADY_LAID_UP');
    expect(repeated.state.finance.cashCents).toBe(laid.state.finance.cashCents);
    expect(invoke('draw_machine_from_layup', opening, { machineId }).code).toBe(
      'ALREADY_DRAWN_OUT',
    );
  });
});

describe('BMS-06 replacement structures can be built', () => {
  test('positive: building after a sale appends one priced asset', () => {
    const opening = withCash(base(), 5_000_000);
    const sold = invoke('sell_structure', opening, { structureId: 'barn' });
    expect(sold.code).toBe('OK');
    const beforeEntries = sold.state.ledger.postings.length;
    const built = invoke('build_structure', sold.state, {
      structureKind: 'barn',
      sqFt: STRUCTURE_BUILD_SPECS['barn']?.sqFt ?? 2_000,
    });
    expect(built.code).toBe('OK');
    expect(structureOf(built.state, 'barn').condition).toBe(100);
    expect(built.state.structures).toHaveLength(opening.structures.length);
    expect(built.state.ledger.postings.length).toBe(beforeEntries + 1);
    expect(dataOf(built)['costCents']).toBe(
      STRUCTURE_BUILD_SPECS['barn']?.costCents,
    );
    expect(() => assertStateInvariants(built.state)).not.toThrow();
  });

  test('negative: a duplicate build leaves cash and ledger untouched', () => {
    const opening = withCash(base(), 5_000_000);
    const duplicate = invoke('build_structure', opening, {
      structureKind: 'machine_shed',
      sqFt: 3_000,
    });
    expect(duplicate.code).toBe('DUPLICATE_STRUCTURE');
    expect(duplicate.state.finance.cashCents).toBe(opening.finance.cashCents);
    expect(duplicate.state.ledger).toBe(opening.ledger);
  });
});

describe('BMS-07 flood exposure is one budget per event', () => {
  test('positive: three nights of one flood charge at most 15 percent', () => {
    let state = withStructure(base(), 'barn', {
      condition: 70,
      fullResaleValueCents: 2_500_000,
    });
    for (let night = 0; night < 3; night += 1) {
      state = applyFloodAssetExposure(
        state,
        state.clock,
        1,
        'EV-FLOOD-A',
      ).state;
    }
    expect(structureOf(state, 'barn').condition).toBe(55);
  });

  test('negative: distinct floods each apply a budget, protection stays zero', () => {
    let state = withStructure(base(), 'barn', { condition: 70 });
    state = applyFloodAssetExposure(state, state.clock, 1, 'EV-FLOOD-A').state;
    state = applyFloodAssetExposure(state, state.clock, 1, 'EV-FLOOD-B').state;
    expect(structureOf(state, 'barn').condition).toBe(40);
    const protectedState = protectAssetsFromFlood(
      withStructure(base(), 'barn', { condition: 70 }),
      ['barn'],
    ).state;
    const after = applyFloodAssetExposure(
      protectedState,
      protectedState.clock,
      1,
      'EV-FLOOD-C',
    ).state;
    expect(structureOf(after, 'barn').condition).toBe(70);
  });
});

describe('BMS-08 sale respects and clears occupancy', () => {
  test('positive: a herd blocks sale until it is moved', () => {
    const state = withStructure(base(), 'barn', {
      id: 'barn',
      ...{},
    });
    const housed = {
      ...state,
      livestock: state.livestock.map((herd) => ({
        ...herd,
        housingId: 'barn',
      })),
    };
    const blocked = invoke('sell_structure', housed, { structureId: 'barn' });
    expect(blocked.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(blocked)['enablingTool']).toBe('move_herd');
    expect(blocked.state.finance.cashCents).toBe(housed.finance.cashCents);
    const cleared = clearHousingId(housed);
    expect(
      invoke('sell_structure', cleared, { structureId: 'barn' }).code,
    ).toBe('OK');
  });

  test('negative: selling an empty shed clears lay-up references only', () => {
    const machineId = base().machinery.machines[0]?.machineId ?? '';
    const stored = withMachine(base(), machineId, {
      layUpStructureId: 'machine_shed',
      laidUp: true,
    });
    const blocked = invoke('sell_structure', stored, {
      structureId: 'machine_shed',
    });
    expect(blocked.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(blocked)['enablingTool']).toBe('draw_machine_from_layup');
    const unstored = stored.machinery.machines.map((machine) => {
      if (machine.machineId !== machineId) return machine;
      const { layUpStructureId: _shedId, ...rest } = machine;
      void _shedId;
      return rest;
    });
    const drawn = { ...stored, machinery: { machines: unstored } };
    const beforeMachine = drawn.machinery.machines.find(
      (machine) => machine.machineId === machineId,
    );
    const sold = invoke('sell_structure', drawn, {
      structureId: 'machine_shed',
    });
    expect(sold.code).toBe('OK');
    const afterMachine = sold.state.machinery.machines.find(
      (machine) => machine.machineId === machineId,
    );
    expect(afterMachine?.condition).toBe(beforeMachine?.condition);
    expect(afterMachine?.resaleValueCents).toBe(
      beforeMachine?.resaleValueCents,
    );
    expect(() => assertStateInvariants(sold.state)).not.toThrow();
  });
});

describe('BMS-09 and BMS-11 sale pricing and schema parity', () => {
  test('positive: caller price and transport are echoed as ignored', () => {
    const state = base();
    const result = invoke('sell_structure', state, {
      structureId: 'barn',
      priceCents: 1,
      transportCents: 999_999_999,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['ignoredArgs']).toContain('priceCents');
    expect(data['ignoredArgs']).toContain('transportCents');
    expect(data['transportCents']).not.toBe(999_999_999);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents + (data['proceedsCents'] as number),
    );
  });

  test('negative: identical structures settle identically', () => {
    const opening = base();
    const first = invoke('sell_structure', opening, {
      structureId: 'barn',
      transportCents: 1,
    });
    const second = invoke('sell_structure', opening, {
      structureId: 'barn',
      transportCents: 2,
    });
    expect(dataOf(first)['netCents'] ?? dataOf(first)['proceedsCents']).toBe(
      dataOf(second)['netCents'] ?? dataOf(second)['proceedsCents'],
    );
  });

  test('positive and negative: provider fallbacks cover handler keys only', () => {
    for (const key of ['structure_id', 'transportCents', 'action']) {
      expect(fallbackArgKeysFor('sell_structure')).toContain(key);
    }
    expect(fallbackArgKeysFor('sell_structure')).not.toContain('notARealKey');
  });
});

describe('BMS-10 damage notices are actionable', () => {
  test('positive: storm and flood codes name registered enabling tools', () => {
    expect(noticeEnablingTool('STRUCTURE_STORM_DAMAGE')).toBe(
      'repair_structure',
    );
    expect(noticeEnablingTool('FLOOD_ASSET_DAMAGE')).toBe(
      'protect_flood_assets',
    );
    const state = applyStructureWeatherDamage(base(), {
      eventId: 'derecho',
      severity: 1,
      structureIds: ['barn'],
      clock: base().clock,
    }).state;
    const observed = buildObservation(state, { seed: 'bms-10' });
    const notice = observed.notices.find(
      (item) => item.code === 'STRUCTURE_STORM_DAMAGE',
    );
    expect(notice?.enablingTool).toBe('repair_structure');
    const barn = observed.infrastructure?.structures.find(
      (item) => item.id === 'barn',
    );
    expect(barn?.stormDamagePct).toBeGreaterThan(0);
    expect(barn?.cause).toBe('derecho');
  });

  test('negative: unrelated notices keep their mapping and quiet days add none', () => {
    expect(noticeEnablingTool('MACHINE_BREAKDOWN')).toBe('repair_machine');
    expect(noticeEnablingTool('NOT_A_CODE')).toBeUndefined();
    const opening = base();
    const observed = buildObservation(opening, { seed: 'bms-10-quiet' });
    expect(
      observed.notices.some(
        (item) =>
          item.code === 'STRUCTURE_STORM_DAMAGE' ||
          item.code === 'FLOOD_ASSET_DAMAGE',
      ),
    ).toBe(false);
  });
});

describe('BMS-12 and BMS-13 structure damage display and wear', () => {
  test('positive: partial repair reduces displayed damage and wear reprices', () => {
    const opening = base();
    const stormed = applyStructureWeatherDamage(opening, {
      eventId: 'hail',
      severity: 1,
      structureIds: ['barn'],
      clock: opening.clock,
    }).state;
    const repairableState = repairable(stormed, 'barn');
    const repaired = invoke('repair_structure', repairableState, {
      structureId: 'barn',
      conditionGain: 20,
    });
    expect(repaired.code).toBe('OK');
    expect(structureOf(repaired.state, 'barn').stormDamagePct).toBe(29);
    const worn = structuresWearNight(opening, {
      clock: { ...opening.clock, day: 30, phase: 'night' },
      seed: 'bms-13',
      inspectionProbability: 0,
    });
    const before = structureOf(opening, 'barn');
    const after = structureOf(worn, 'barn');
    expect(after.condition).toBeLessThan(before.condition);
    expect(after.resaleValueCents).toBeLessThan(before.resaleValueCents);
    expect(assetFullConditionValueCents(after)).toBe(
      assetFullConditionValueCents(before),
    );
  });

  test('negative: quiet days and protected floods leave a sound structure clean', () => {
    const opening = base();
    const untouched = structuresWearNight(opening, {
      clock: { ...opening.clock, day: 29, phase: 'night' },
      seed: 'bms-13',
      inspectionProbability: 0,
    });
    expect(untouched).toBe(opening);
    const protectedState = protectAssetsFromFlood(opening, ['barn']).state;
    const after = applyFloodAssetExposure(
      protectedState,
      opening.clock,
      1,
      'EV-FLOOD-QUIET',
    ).state;
    const observed = buildObservation(after, { seed: 'bms-12-quiet' });
    const barn = observed.infrastructure?.structures.find(
      (item) => item.id === 'barn',
    );
    expect(barn?.stormDamagePct).toBe(0);
    expect(barn?.floodProtected).toBe(false);
  });
});

describe('BMS-13 canonical structure write', () => {
  test('positive: the write helper keeps basis and resale coupled', () => {
    const structure = structureOf(base(), 'barn');
    const written = applyStructureConditionWrite(structure, 35);
    expect(written.condition).toBe(35);
    expect(written.fullResaleValueCents).toBe(
      assetFullConditionValueCents(structure),
    );
    expect(written.resaleValueCents).toBe(
      Math.round((written.fullResaleValueCents * 35) / 100),
    );
    expect(STRUCTURE_FAILED_CONDITION_PCT).toBe(20);
  });
});
