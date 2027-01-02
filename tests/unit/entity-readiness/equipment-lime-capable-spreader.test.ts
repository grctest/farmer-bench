/** Acceptance regressions for the lime-capable spreader findings (LCS-001..015). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyLimeWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  factoryOptionCapabilityMismatch,
  machineSaleQuoteCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { applyLime } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };

/** Morning clock on the given day, with tick/day/phase dimensions agreeing. */
function clockOnDay(day: number) {
  return clockAtTick((day - 1) * PHASES_PER_DAY);
}
const SPREADER_ID = 'M-LCS-SPREADER';
const SPREADER_EQUIPMENT_ID = 'lime_capable_spreader';
const TRACTOR_EQUIPMENT_ID = 'utility_tractor_75';
const context = { catalog };

/** Opening state with enough cash to purchase the implement and its kit. */
function baseState(): FarmState {
  const state = buildStartingState(catalog);
  return { ...state, finance: { ...state.finance, cashCents: 50_000_000 } };
}

/** Direct tool invocation with the real catalog wired in. */
function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

/** Result payload as a record. */
function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

/** Opening 75-hp power unit. */
function tractorOf(state: FarmState) {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === TRACTOR_EQUIPMENT_ID,
  );
  if (found === undefined) throw new Error('missing utility tractor');
  return found;
}

/** Adds an owned spreader, with or without the factory kit. */
function withSpreader(state: FarmState, kitted = true): FarmState {
  const spreader = {
    machineId: SPREADER_ID,
    equipmentId: SPREADER_EQUIPMENT_ID,
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    fullConditionValueCents: 2_400_000,
    resaleValueCents: 2_400_000,
    winterDiesel: true,
    ...(kitted
      ? { configure: { installedOptions: ['lime_spreader_kit'] } }
      : {}),
  };
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [...state.machinery.machines, spreader as never],
    },
  };
}

/** Adds delivered lime tons. */
function withLime(state: FarmState, quantity = 100): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-LCS-LIME',
        productId: 'lime',
        quantity,
        unit: 't',
        valueCents: 100_000,
      },
    ],
  };
}

/** An acidic first field so a lime application is agronomically in-window. */
function withAcidicField(state: FarmState, ph = 5.6): FarmState {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0 ? { ...field, soil: { ...field.soil, ph } } : field,
    ),
  };
}

/** One hopper-load lime booking (0.4 t on one acre). */
const ONE_LOAD_BOOKING = { tonsPerAcre: 0.4, acres: 1 };

/** Minimal lime_soil work order for gate-level tests. */
function limeOrder(
  state: FarmState,
  spreaderId?: string,
  incorporationPlanned?: boolean,
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 12.2, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const created = createWorkOrder({
    id: 'WO-LCS-001',
    operation: 'fertilize',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
  });
  return {
    ...created,
    effectData: {
      kind: 'lime_soil',
      tonsPerAcre: 2,
      ...(spreaderId === undefined ? {} : { spreaderId }),
      ...(incorporationPlanned === undefined ? {} : { incorporationPlanned }),
    },
  };
}

/** Lime effect of an order, with a type guard so tests stay explicit. */
function limeEffect(order: WorkOrderState) {
  const effect = order.effectData;
  if (effect?.kind !== 'lime_soil') throw new Error('not a lime order');
  return effect;
}

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
describe('LCS-001 booking requires an owned kitted spreader', () => {
  test('positive: a kitted spreader books the lime pass', () => {
    const state = withAcidicField(withLime(withSpreader(baseState())));
    const booked = invoke('apply_lime', state, {
      field_id: state.fields[0]?.id,
      ...ONE_LOAD_BOOKING,
      incorporationPlanned: true,
      spreaderId: SPREADER_ID,
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = booked.state.workOrders.find(
      (candidate) => candidate.effectData?.kind === 'lime_soil',
    );
    expect(order?.effectData).toMatchObject({ spreaderId: SPREADER_ID });
  });

  test('negative: omitting spreaderId is refused without touching state', () => {
    const state = withLime(withSpreader(baseState()));
    const refused = invoke('apply_lime', state, {
      field_id: state.fields[0]?.id,
      tonsPerAcre: 2,
    });
    expect(refused.code).toBe('LIME_SPREADER_REQUIRED');
    expect(isKnownToolCode(refused.code)).toBe(true);
    expect(refused.state).toBe(state);
    expect(refused.state.inventory).toBe(state.inventory);
    expect(refused.state.ledger).toBe(state.ledger);
  });

  test('negative: naming a tractor is refused with a buy hint', () => {
    const state = withLime(withSpreader(baseState()));
    const tractor = tractorOf(state);
    const refused = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      tonsPerAcre: 2,
      spreaderId: tractor.machineId,
    });
    expect(refused.code).toBe('LIME_SPREADER_REQUIRED');
    expect(dataOf(refused)['enablingTool']).toBe('buy_machine');
  });

  test('negative: an un-kitted spreader is refused with a configure hint', () => {
    const state = withLime(withSpreader(baseState(), false));
    const refused = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      tonsPerAcre: 2,
      spreaderId: SPREADER_ID,
    });
    expect(refused.code).toBe('LIME_SPREADER_REQUIRED');
    expect(dataOf(refused)['enablingTool']).toBe('configure_machine');
  });
});

describe('LCS-015 incorporation flag defaults to surface credit', () => {
  test('positive: explicit incorporation earns full pH credit', () => {
    const state = withLime(withSpreader(baseState()));
    const order = limeOrder(state, SPREADER_ID, true);
    const settled = applyLimeWorkOrder(
      state,
      order,
      limeEffect(order),
      state.clock,
    );
    expect(settled.fields[0]?.lime?.status).toBe('incorporated');
  });

  test('negative: an omitted flag earns only surface credit', () => {
    const state = withAcidicField(withLime(withSpreader(baseState())));
    const booked = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      ...ONE_LOAD_BOOKING,
      spreaderId: SPREADER_ID,
    });
    const order = booked.state.workOrders.find(
      (candidate) => candidate.effectData?.kind === 'lime_soil',
    );
    expect(order?.effectData).toMatchObject({ incorporationPlanned: false });
    if (order === undefined) throw new Error('missing lime order');
    const settled = applyLimeWorkOrder(
      state,
      order,
      limeEffect(order),
      state.clock,
    );
    expect(settled.fields[0]?.lime?.status).toBe(
      'applied_pending_incorporation',
    );
    const before = state.fields[0]?.soil.ph ?? 7;
    expect(settled.fields[0]?.soil.ph ?? 7).toBeLessThan(6.8);
    expect(settled.fields[0]?.soil.ph ?? 7).toBeGreaterThan(before);
  });
});

describe('LCS-013 pre-consumption lime disclosure', () => {
  test('positive: booking echoes rate, acres, catalog width and pH step', () => {
    const state = withAcidicField(withLime(withSpreader(baseState())));
    const booked = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      ...ONE_LOAD_BOOKING,
      incorporationPlanned: true,
      spreaderId: SPREADER_ID,
    });
    const data = dataOf(booked);
    expect(data['tonsPerAcre']).toBe(0.4);
    expect(data['fieldAcres']).toBe(1);
    expect(data['workingWidthM']).toBe(12.2);
    expect(data['expectedPhDelta']).toBeGreaterThan(0);
    const warnings = data['warnings'];
    expect(Array.isArray(warnings)).toBe(true);
    expect(JSON.stringify(warnings)).toContain('locked at completion');
  });

  test('negative: a refused booking emits no pre-consumption disclosure', () => {
    const state = withLime(withSpreader(baseState()));
    const refused = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      tonsPerAcre: 2,
    });
    expect(dataOf(refused)['expectedPhDelta']).toBeUndefined();
    expect(dataOf(refused)['workingWidthM']).toBeUndefined();
  });
});

describe('LCS-002 activation enforces the spreader capability and kit', () => {
  test('positive: tractor with attached kitted spreader activates', () => {
    const state = withLime(withSpreader(baseState()));
    const tractor = tractorOf(state);
    const unit = { ...tractor, attachmentId: SPREADER_EQUIPMENT_ID };
    const verdict = machineCapabilityVerdict(
      state,
      limeOrder(state, SPREADER_ID),
      unit,
      catalogView,
      { attachmentId: SPREADER_EQUIPMENT_ID },
    );
    expect(verdict.ok).toBe(true);
  });

  test('negative: a bare tractor is refused for a lime order', () => {
    const state = withLime(withSpreader(baseState()));
    const verdict = machineCapabilityVerdict(
      state,
      limeOrder(state, SPREADER_ID),
      tractorOf(state),
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.reason).toBe('lime requires a lime-capable spreader');
  });

  test('negative: an attached but un-kitted spreader is refused', () => {
    const state = withLime(withSpreader(baseState(), false));
    const unit = {
      ...tractorOf(state),
      attachmentId: SPREADER_EQUIPMENT_ID,
    };
    const verdict = machineCapabilityVerdict(
      state,
      limeOrder(state, SPREADER_ID),
      unit,
      catalogView,
      { attachmentId: SPREADER_EQUIPMENT_ID },
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.enablingTool).toBe('configure_machine');
  });
});

describe('LCS-003 acquisition checks factory-option capability', () => {
  test('positive: buying the spreader with its kit charges both price parts', () => {
    const bought = invoke('buy_machine', baseState(), {
      equipmentId: SPREADER_EQUIPMENT_ID,
      options: ['lime_spreader_kit'],
    });
    expect(bought.code).toBe('OK');
    const mintedId = String(dataOf(bought)['machineId']);
    const machine = bought.state.machinery.machines.find(
      (candidate) => candidate.machineId === mintedId,
    );
    expect(machine?.purchaseCostCents).toBe(2_460_000);
    expect(machine?.configure?.installedOptions).toContain('lime_spreader_kit');
  });

  test('negative: buying a tractor with the lime kit is refused', () => {
    const state = baseState();
    const refused = invoke('buy_machine', state, {
      equipmentId: TRACTOR_EQUIPMENT_ID,
      machineId: 'M-LCS-TRACTOR-KIT',
      options: ['lime_spreader_kit'],
    });
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(dataOf(refused)['optionId']).toBe('lime_spreader_kit');
    expect(refused.state).toBe(state);
    expect(refused.state.ledger).toBe(state.ledger);
  });

  test('negative: leasing a tractor with the lime kit is refused', () => {
    const state = baseState();
    const refused = invoke('lease_machine', state, {
      equipmentId: TRACTOR_EQUIPMENT_ID,
      machineId: 'M-LCS-LEASE-KIT',
      options: ['lime_spreader_kit'],
    });
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(refused.state).toBe(state);
  });

  test('the shared helper names the first mismatched option', () => {
    expect(
      factoryOptionCapabilityMismatch(['lime_spreader_kit'], ['fertilize']),
    ).toBeUndefined();
    expect(
      factoryOptionCapabilityMismatch(
        ['lime_spreader_kit'],
        ['transport_machine'],
      ),
    ).toBe('lime_spreader_kit');
  });
});

describe('LCS-005 late orders cannot clear the seven-day lead', () => {
  test('positive: a day-60 order arrives on day 67', () => {
    const state = baseState();
    const ordered = invoke(
      'buy_machine',
      { ...state, clock: clockOnDay(60) },
      {
        equipmentId: SPREADER_EQUIPMENT_ID,
        machineId: 'M-LCS-ON_TIME',
      },
    );
    expect(ordered.code).toBe('OK');
    expect(dataOf(ordered)['availableDay']).toBe(67);
  });

  test('negative: a day-360 purchase is refused before any posting', () => {
    const state = { ...baseState(), clock: clockOnDay(360) };
    const refused = invoke('buy_machine', state, {
      equipmentId: SPREADER_EQUIPMENT_ID,
      machineId: 'M-LCS-TOO_LATE',
    });
    expect(refused.code).toBe('LEAD_TIME_EXCEEDS_HORIZON');
    expect(isKnownToolCode(refused.code)).toBe(true);
    expect(refused.state).toBe(state);
    expect(
      refused.state.machinery.machines.some(
        (machine) => machine.machineId === 'M-LCS-TOO_LATE',
      ),
    ).toBe(false);
  });

  test('negative: a day-360 lease is refused as well', () => {
    const base = baseState();
    const state = { ...base, clock: clockOnDay(360) };
    const refused = invoke('lease_machine', state, {
      equipmentId: SPREADER_EQUIPMENT_ID,
      machineId: 'M-LCS-LEASE_LATE',
    });
    expect(refused.code).toBe('LEAD_TIME_EXCEEDS_HORIZON');
    expect(refused.state).toBe(state);
  });
});

describe('LCS-006 factory kit value survives into the resale basis', () => {
  test('positive: a kitted spreader has a higher full basis and sale quote', () => {
    const state = withSpreader(baseState(), false);
    const kitted = invoke('configure_machine', state, {
      machineId: SPREADER_ID,
      options: ['lime_spreader_kit'],
    });
    expect(kitted.code).toBe('OK');
    const kitless = invoke('configure_machine', state, {
      machineId: SPREADER_ID,
    });
    expect(kitless.code).toBe('OK');
    const withKit = kitted.state.machinery.machines.find(
      (machine) => machine.machineId === SPREADER_ID,
    );
    const withoutKit = kitless.state.machinery.machines.find(
      (machine) => machine.machineId === SPREADER_ID,
    );
    if (withKit === undefined || withoutKit === undefined) {
      throw new Error('missing spreader after configure');
    }
    expect(withKit.fullConditionValueCents).toBe(
      (withoutKit.fullConditionValueCents ?? 0) + 60_000,
    );
    expect(machineSaleQuoteCents(withKit)).toBeGreaterThan(
      machineSaleQuoteCents(withoutKit),
    );
  });

  test('negative: a configure with no options leaves the basis unchanged', () => {
    const state = withSpreader(baseState(), false);
    const before = state.machinery.machines.find(
      (machine) => machine.machineId === SPREADER_ID,
    );
    const after = invoke('configure_machine', state, {
      machineId: SPREADER_ID,
    });
    const result = after.state.machinery.machines.find(
      (machine) => machine.machineId === SPREADER_ID,
    );
    expect(result?.fullConditionValueCents).toBe(
      before?.fullConditionValueCents,
    );
    expect(result?.resaleValueCents).toBe(before?.resaleValueCents);
  });
});

describe('LCS-004 provider schema exposes acquisition option aliases', () => {
  test('positive: buy and lease admit all three option aliases', () => {
    for (const toolName of ['buy_machine', 'lease_machine']) {
      expect(fallbackArgKeysFor(toolName)).toContain('options');
      expect(fallbackArgKeysFor(toolName)).toContain('optionIds');
      expect(fallbackArgKeysFor(toolName)).toContain('option_ids');
    }
  });

  test('negative: an unknown option price key is not exposed', () => {
    expect(fallbackArgKeysFor('buy_machine')).not.toContain('optionPriceCents');
  });
});

describe('LCS-F01 worn-spreader uniformity derives from the persisted machine', () => {
  function withFertilizer(state: FarmState): FarmState {
    return {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-LCS-FERT',
          productId: 'fertilizer-n',
          quantity: 5_000,
          unit: 'lb',
          valueCents: 100_000,
        },
      ],
    };
  }
  function withSpreaderCondition(
    state: FarmState,
    condition: number,
  ): FarmState {
    return {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === SPREADER_ID
            ? { ...machine, condition }
            : machine,
        ),
      },
    };
  }

  test('positive: a condition-45 spreader settles at the worn rate', () => {
    const state = withSpreaderCondition(
      withFertilizer(withSpreader(baseState())),
      45,
    );
    const res = invoke('fertilise_field', state, {
      field_id: state.fields[0]?.id,
      product_id: 'fertilizer-n',
      rate_lb_ac: 100,
      spreaderId: SPREADER_ID,
    });
    expect(['OK', 'QUEUED']).toContain(res.code);
    const data = dataOf(res);
    expect(data['uniformityFactor']).toBe(0.67);
    expect(data['actualRateLbPerAcre']).toBe(67);
  });

  test('negative: caller wornSpreader:false cannot override a worn machine', () => {
    const state = withSpreaderCondition(
      withFertilizer(withSpreader(baseState())),
      45,
    );
    const res = invoke('fertilise_field', state, {
      field_id: state.fields[0]?.id,
      product_id: 'fertilizer-n',
      rate_lb_ac: 100,
      spreaderId: SPREADER_ID,
      wornSpreader: false,
    });
    expect(['OK', 'QUEUED']).toContain(res.code);
    const data = dataOf(res);
    expect(data['actualRateLbPerAcre']).toBe(67);
    expect(data['ignoredArgs']).toMatchObject({ wornSpreader: false });
  });
});

describe('LCS-F02 the 400 kg hopper caps a single lime order', () => {
  test('positive: a 400 kg order on one acre books in one hopper load', () => {
    const state = withAcidicField(withLime(withSpreader(baseState())));
    const booked = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      ...ONE_LOAD_BOOKING,
      spreaderId: SPREADER_ID,
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    expect(dataOf(booked)['hopperLoads']).toBe(1);
  });

  test('negative: a multi-ton order is refused with the hopper capacity', () => {
    const state = withAcidicField(withLime(withSpreader(baseState())));
    const refused = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      tonsPerAcre: 2,
      acres: 20,
      spreaderId: SPREADER_ID,
      incorporationPlanned: true,
    });
    expect(refused.code).toBe('LIME_HOPPER_CAPACITY_EXCEEDED');
    expect(isKnownToolCode(refused.code)).toBe(true);
    const data = dataOf(refused);
    expect(data['limeHopperCapacityKg']).toBe(400);
    expect(data['hopperLoads']).toBe(100);
    expect(data['enablingTool']).toBe('apply_lime');
  });
});

describe('LCS-F03 in-band pH and stale lime are booking gates', () => {
  test('negative: an in-band field is refused with the agronomic window code', () => {
    const state = withAcidicField(withLime(withSpreader(baseState())), 6.6);
    const refused = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      ...ONE_LOAD_BOOKING,
      spreaderId: SPREADER_ID,
    });
    expect(refused.code).toBe('LIME_AGRONOMIC_WINDOW_CLOSED');
    expect(dataOf(refused)['enablingTool']).toBe('get_soil_status');
  });

  test('negative: pH above the ceiling remains refused', () => {
    const state = withAcidicField(withLime(withSpreader(baseState())), 7.5);
    const refused = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      ...ONE_LOAD_BOOKING,
      spreaderId: SPREADER_ID,
    });
    expect(refused.code).toBe('LIME_AGRONOMIC_WINDOW_CLOSED');
  });

  test('positive: acidic field books and names soil_test for stale lime', () => {
    const base = withAcidicField(withLime(withSpreader(baseState())));
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      clock: clockOnDay(300),
      fields: [
        {
          ...field,
          lime: {
            status: 'incorporated',
            appliedYearIndex: 0,
            appliedDay: 1,
          },
        },
      ],
    };
    const booked = invoke('apply_lime', state, {
      fieldId: field.id,
      ...ONE_LOAD_BOOKING,
      spreaderId: SPREADER_ID,
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    expect(dataOf(booked)['agronomicEnablingTools']).toContain('soil_test');
  });
});

describe('LCS-F04 activation binds the kitted spreader and the 12.2 m width', () => {
  test('positive: auto-binding uses the spreader width without a prior configure', () => {
    const state = withAcidicField(withLime(withSpreader(baseState())));
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const booked = invoke('apply_lime', state, {
      fieldId: field.id,
      ...ONE_LOAD_BOOKING,
      spreaderId: SPREADER_ID,
      incorporationPlanned: true,
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const expected = planOperation(
      { acres: 1, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 12.2, speedKmh: 6, baseEfficiency: 0.8 },
    ).areaRateAcH;
    expect(Number(dataOf(booked)['areaRateAcH'])).toBeCloseTo(expected, 3);
  });

  test('negative: a spreader with no power unit is IMPLEMENT_INCOMPATIBLE', () => {
    const base = withAcidicField(withLime(withSpreader(baseState())));
    const state: FarmState = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.filter(
          (machine) => machine.machineId === SPREADER_ID,
        ),
      },
    };
    const refused = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      ...ONE_LOAD_BOOKING,
      spreaderId: SPREADER_ID,
    });
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(dataOf(refused)['enablingTool']).toBe('configure_machine');
  });
});

describe('LCS-F06 lime never lowers an in-band pH', () => {
  test('pH 6.9 is unchanged by a lime pass', () => {
    const state = withAcidicField(baseState(), 6.9);
    const soil = state.fields[0]?.soil;
    if (soil === undefined) throw new Error('missing soil');
    expect(applyLime(soil, 2).ph).toBe(6.9);
  });
});

describe('LCS-F05 a worn spreader slows the lime pass', () => {
  function stateWithSpreaderCondition(condition: number): FarmState {
    const base = withAcidicField(
      withLime(withSpreader(buildStartingState(catalog))),
    );
    return {
      ...base,
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === SPREADER_ID
            ? { ...machine, condition }
            : machine,
        ),
      },
    };
  }

  function firstTickProgress(condition: number): number {
    const state = stateWithSpreaderCondition(condition);
    const booked = invoke('apply_lime', state, {
      fieldId: state.fields[0]?.id,
      tonsPerAcre: 0.01,
      spreaderId: SPREADER_ID,
      incorporationPlanned: true,
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const after = runScheduler(booked.state, 1, booked.state.clock, {
      crew: 1,
      machines: 1,
      trucks: 0,
    });
    return (
      after.state.workOrders.find(
        (order) => order.effectData?.kind === 'lime_soil',
      )?.progressPct ?? 0
    );
  }

  test('condition-45 spreader runs at the machine-work-rate factor', () => {
    const full = firstTickProgress(100);
    const worn = firstTickProgress(45);
    expect(full).toBeGreaterThan(0);
    expect(worn).toBeGreaterThan(0);
    expect(worn / full).toBeCloseTo(0.8167, 2);
  });
});
