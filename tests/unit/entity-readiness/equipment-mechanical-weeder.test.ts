/** Acceptance regressions for the mechanical-weeder fixes (MW-25-*). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  fieldMoaResistance,
  MECHANICAL_RESISTANCE_RELIEF_PER_PASS,
} from '../../../src/farmbench/engine/agronomy.ts';
import {
  MIN_WEED_SEEDBANK_FOR_PASS,
  weedStageFromSeedbank,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  auctionHammerWithReserve,
  realisticResaleValueCents,
  repairNetNavCents,
  repairValueGainCents,
  resaleValueAtCondition,
} from '../../../src/farmbench/engine/machinery.ts';
import { workOrderFuelBurnL } from '../../../src/farmbench/engine/machinery-system.ts';
import { environmentalReadinessAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  postWorkOrderCosts,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { machineryToolEntries } from '../../../src/farmbench/tools/registry/machinery.ts';
import { configureMachineToolEntry } from '../../../src/farmbench/tools/registry/machinery-configure.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function firstField(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return field;
}

function tractor(state: FarmState) {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'utility_tractor_75',
  );
  if (found === undefined) throw new Error('missing tractor');
  return found;
}

/** Synthetic weeder on a power-unit state shell, registered in the fleet. */
function weeder(state: FarmState, condition = 58) {
  const shell = tractor(state);
  const { attachmentId: _a, headerId: _h, fuelTankL: _f, ...rest } = shell;
  void _a;
  void _h;
  void _f;
  return {
    ...rest,
    machineId: 'M-MW-WEEDER',
    equipmentId: 'mechanical_weeder',
    condition,
  };
}

function stateWithWeeder(condition = 58): FarmState {
  const state = baseState();
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [...state.machinery.machines, weeder(state, condition)],
    },
  };
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

/** Minimal active work order bound to a machine and operator. */
function activeOrder(
  state: FarmState,
  operation: WorkOrderState['operation'],
  machineId: string,
  extra: Partial<WorkOrderState> = {},
): WorkOrderState {
  const field = firstField(state);
  const plan = planOperation(
    { acres: field.acres, widthM: 100, lengthM: 100 },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
  return {
    ...activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: `WO-MW-${operation}`,
          operation,
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: state.clock.ticks,
        }),
        machineId,
        'W-owner',
      ),
      state.clock.ticks,
    ),
    ...extra,
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
describe('MW-25-03 un-lay is reachable and advertised', () => {
  test('positive: the laid-up alert points at the unlay recovery tool', () => {
    const state = baseState();
    const machine = tractor(state);
    const laid = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? {
                ...candidate,
                laidUp: true,
                layUpYearIndex: state.clock.yearIndex,
              }
            : candidate,
        ),
      },
    };
    const alert = environmentalReadinessAlerts(laid, undefined).find(
      (candidate) => candidate.id === `machine:laid_up:${machine.machineId}`,
    );
    expect(alert?.enablingTool).toBe('unlay_machine');
  });

  test('negative: an unlaid machine emits no laid-up alert', () => {
    const state = baseState();
    expect(
      environmentalReadinessAlerts(state, undefined).some((alert) =>
        alert.id.startsWith('machine:laid_up:'),
      ),
    ).toBe(false);
  });
});

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
describe('MW-25-04 single fuel authority and no phantom implement burn', () => {
  test('negative: a weeder-only fleet burns zero litres', () => {
    const state = stateWithWeeder();
    const weederId = 'M-MW-WEEDER';
    expect(
      workOrderFuelBurnL({
        state,
        machineId: weederId,
        operation: 'weed',
        hours: 4,
        clock: state.clock,
        fieldId: firstField(state).id,
        equipment: catalog.equipment,
      }),
    ).toBe(0);
  });

  test('negative: zero burn posts no fuel cash but still preserves wear posting', () => {
    const state = stateWithWeeder();
    const order = activeOrder(state, 'weed', 'M-MW-WEEDER');
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    expect(postWorkOrderCosts(state, order, 0, 0)).toBe(state);
    const withWear = postWorkOrderCosts(state, order, 0, 0.5);
    expect(accountBalanceCents(withWear.ledger, 'cash')).toBe(cashBefore - 50);
    expect(
      withWear.ledger.postings.some((posting) =>
        posting.entries.some((entry) => entry.accountId === 'fuel'),
      ),
    ).toBe(false);
  });

  test('positive: a tractor with a tank keeps its catalog-derived burn', () => {
    const state = baseState();
    const burn = workOrderFuelBurnL({
      state,
      machineId: tractor(state).machineId,
      operation: 'till',
      hours: 2,
      clock: state.clock,
      fieldId: firstField(state).id,
      equipment: catalog.equipment,
    });
    expect(burn).toBeGreaterThan(0);
  });
});

describe('MW-25-05 cold-start risk is stored and disclosed as a percentage', () => {
  test('positive: a 25% stored risk raises a named cold-start alert', () => {
    const state = baseState();
    const machine = tractor(state);
    const cold = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, coldStartRiskPct: 25 }
            : candidate,
        ),
      },
    };
    const alert = environmentalReadinessAlerts(cold, undefined).find(
      (candidate) => candidate.id === `machine:cold_start:${machine.machineId}`,
    );
    expect(alert?.severity).toBe('medium');
    expect(alert?.enablingTool).toBe('refuel');
  });

  test('negative: a fraction (0.25) is below the alert threshold', () => {
    const state = baseState();
    const machine = tractor(state);
    const fractional = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, coldStartRiskPct: 0.25 }
            : candidate,
        ),
      },
    };
    expect(
      environmentalReadinessAlerts(fractional, undefined).some(
        (alert) => alert.id === `machine:cold_start:${machine.machineId}`,
      ),
    ).toBe(false);
  });

  test('negative: the status fallback reports a percentage, not a fraction', () => {
    const state = baseState();
    const machine = tractor(state);
    const status = findStatus();
    const result = status(state, {}, { catalog, seed: 'mw25-status' });
    const row = dataOf(result)['machines'] as readonly Record<
      string,
      unknown
    >[];
    const reported = row.find(
      (candidate) => candidate['machineId'] === machine.machineId,
    );
    expect(typeof reported?.['coldStartRiskPct']).toBe('number');
    expect(reported?.['coldStartRiskPct']).toBeGreaterThanOrEqual(0);
    expect(reported?.['coldStartRiskPct']).toBeLessThanOrEqual(100);
    expect(source('engine/machinery-system.ts')).toContain('risk * 100');
  });
});

function findStatus() {
  const entry = machineryToolEntries.find(
    (candidate) => candidate.tool.name === 'get_machinery_status',
  );
  if (entry === undefined) throw new Error('missing get_machinery_status');
  return entry.tool.invoke;
}

describe('MW-25-07 attach/travel hours reach the bound order and operator', () => {
  const hiredWorker = {
    id: 'W-MW-HIRED',
    role: 'operator',
    skill: 0.8,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    certifications: [],
  };

  function configureState() {
    const state = baseState();
    const power = tractor(state);
    const paired = weeder(state, 58);
    const order = activeOrder(state, 'weed', power.machineId, {
      operatorId: hiredWorker.id,
    });
    return {
      state: {
        ...state,
        labour: { workers: [hiredWorker], wagesPayableCents: 0 },
        machinery: {
          machines: state.machinery.machines.map((candidate) =>
            candidate.machineId === power.machineId
              ? { ...candidate, attachmentId: paired.machineId }
              : candidate,
          ),
        },
        workOrders: [order],
      },
      power,
      paired,
      order,
    };
  }

  test('positive: attaching an implement charges 0.5 h and the travel km', () => {
    const { state, power, paired } = configureState();
    const result = configureMachineToolEntry.tool.invoke(
      state,
      { machineId: power.machineId, attachmentId: paired.equipmentId },
      { catalog, seed: 'mw25-configure' },
    );
    const payload = dataOf(result);
    expect(payload['switchHours']).toBe(0.5);
    expect(payload['attachChanged']).toBe(true);
    const order = result.state.workOrders[0];
    expect(order?.switchHoursPending).toBe(0.5);
    expect(order?.remainingDistanceKm).toBeGreaterThan(
      state.workOrders[0]?.remainingDistanceKm ?? 0,
    );
    const worker = result.state.labour?.workers.find(
      (candidate) => candidate.id === hiredWorker.id,
    );
    expect(worker?.payAccruedCents ?? 0).toBeGreaterThan(0);
  });

  test('negative: reconfiguring without an attachment change books nothing', () => {
    const { state, power } = configureState();
    const result = configureMachineToolEntry.tool.invoke(
      state,
      { machineId: power.machineId, tyrePressureKpa: 140 },
      { catalog, seed: 'mw25-configure-noop' },
    );
    expect(dataOf(result)['switchHours']).toBe(0);
    expect(result.state.workOrders[0]?.switchHoursPending ?? 0).toBe(0);
  });
});

describe('MW-25-08 catalog-derived capacity and attachment condition', () => {
  test('positive: a worn attached weeder slows the same tractor pass', () => {
    const rateAt = (weederCondition: number) => {
      const state = stateWithWeeder(weederCondition);
      const power = tractor(state);
      const order = activeOrder(state, 'weed', power.machineId, {
        configuredAttachmentId: 'mechanical_weeder',
      });
      return runScheduler(
        { ...state, workOrders: [order] },
        2,
        state.clock,
        { crew: 1, machines: 1, trucks: 0 },
        catalog.crops,
        'mw25-rate',
        catalog.equipment,
      );
    };
    const fresh = rateAt(100);
    const worn = rateAt(58);
    expect(worn.progressed[0]?.order.progressPct ?? 0).toBeLessThan(
      fresh.progressed[0]?.order.progressPct ?? 0,
    );
  });

  test('negative: oversized caller geometry cannot inflate catalog capacity', () => {
    const text = source('tools/registry-work-orders.ts');
    expect(text).toContain('const capacityRow = headerRow ?? implementRow;');
    expect(text).toMatch(
      /capacityRow\?\.working_width_m[\s\S]{0,160}?: requestedWidth/,
    );
    expect(weedStageFromSeedbank(0.3)).toBe('medium');
  });
});

// @lat: [[machinery-labor#Machinery, labor, and stores#Shop, parts and preventive maintenance]]
describe('MW-25-11 repair NAV readout uses the haircut basis', () => {
  function agedWeeder(): FarmState['machinery']['machines'][number] {
    const state = stateWithWeeder();
    const machine = weeder(state, 58);
    return { ...machine, engineHours: 2000 };
  }

  test('positive: the reported gain never exceeds the unhaircut full-basis gain', () => {
    const machine = agedWeeder();
    expect(repairValueGainCents(machine, 20)).toBeLessThanOrEqual(
      resaleValueAtCondition(machine, 78) - resaleValueAtCondition(machine, 58),
    );
  });

  test('negative: a large cash quote can turn the haircut NAV change negative', () => {
    const machine = agedWeeder();
    const gain = repairValueGainCents(machine, 5);
    expect(repairNetNavCents(machine, 5, gain + 1)).toBe(-1);
    expect(gain).toBeLessThanOrEqual(
      realisticResaleValueCents(machine, 63) -
        realisticResaleValueCents(machine, 58),
    );
  });
});

describe('MW-25-13 mechanical control relieves spray resistance', () => {
  const mode = 'mode-a';
  const nextYearTick = PHASES.length * 365;
  function spray(id: string, fieldId: string): WorkOrderState {
    return {
      id,
      operation: 'spray',
      fieldId,
      acres: 10,
      machineId: 'M-SPRAY',
      operatorId: 'W-owner',
      status: 'complete',
      lastProgressTick: 0,
      effectData: { kind: 'spray_field', modeOfAction: mode },
    } as unknown as WorkOrderState;
  }
  function weed(id: string, fieldId: string): WorkOrderState {
    return {
      id,
      operation: 'weed',
      fieldId,
      acres: 10,
      machineId: 'M-WEED',
      operatorId: 'W-owner',
      status: 'complete',
      lastProgressTick: nextYearTick,
    } as unknown as WorkOrderState;
  }

  test('positive: repeated sprays build resistance that a weeding pass walks back', () => {
    const sprayed = [spray('WO-S1', 'F-1'), spray('WO-S2', 'F-1')];
    const before = fieldMoaResistance(sprayed, 'F-1');
    const after = fieldMoaResistance([...sprayed, weed('WO-W1', 'F-1')], 'F-1');
    expect(before).toBeGreaterThan(0);
    expect(after).toBeLessThan(before);
    expect(after).toBeGreaterThanOrEqual(0);
  });

  test('negative: a weeding pass alone creates no resistance or free credit', () => {
    expect(fieldMoaResistance([weed('WO-W2', 'F-1')], 'F-1')).toBe(0);
    expect(MECHANICAL_RESISTANCE_RELIEF_PER_PASS).toBeGreaterThan(0);
  });
});

describe('MW-25-14 clean fields are refused without a charge', () => {
  function activateAt(seedbank: number) {
    const state = baseState();
    const field = firstField(state);
    const machines = state.machinery.machines.map((candidate) => ({
      ...candidate,
      equipmentId: 'mechanical_weeder',
    }));
    const weederState = {
      ...state,
      machinery: { machines },
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, weedSeedbank: seedbank }
          : candidate,
      ),
      workOrders: [
        createWorkOrder({
          id: 'WO-MW-CLEAN',
          operation: 'weed',
          fieldId: field.id,
          acres: field.acres,
          plan: planOperation(
            { acres: field.acres, widthM: 100, lengthM: 100 },
            { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
          ),
          createdTick: state.clock.ticks,
          machineId: machines[0]?.machineId ?? 'M-1',
          operatorId: 'W-owner',
        }),
      ],
    };
    const order = weederState.workOrders[0];
    if (order === undefined) throw new Error('missing order');
    return activateOperationWorkOrder(
      weederState,
      { id: order.id, machineId: order.machineId ?? '', operatorId: 'W-owner' },
      { crew: 1, machines: 1, trucks: 0 },
      {
        equipment: { machines: catalog.equipment.machines },
        crops: catalog.crops,
      },
    );
  }

  test('negative: a near-clean field is refused with the clean-field code', () => {
    const result = activateAt(0.02);
    expect(result.code).toBe('WEED_PRESSURE_BELOW_THRESHOLD');
    expect(dataOf(result)['enablingTool']).toBe('scout_field');
    expect(result.state).toBeDefined();
  });

  test('positive: a weedy field clears the published floor', () => {
    expect(MIN_WEED_SEEDBANK_FOR_PASS).toBeLessThan(0.3);
    expect(weedStageFromSeedbank(0.3)).not.toBe('small');
    const result = activateAt(0.3);
    expect(result.code).not.toBe('WEED_PRESSURE_BELOW_THRESHOLD');
  });
});

describe('MW-25-15 auction reserveMet reports the hammer decision', () => {
  test('positive: the success payload reuses the engine hammer verdict', () => {
    expect(source('tools/registry/machinery-auction.ts')).toContain(
      'reserveMet: hammer.reserveMet',
    );
    const hammer = auctionHammerWithReserve({
      bookCents: 100_000,
      condition: 100,
      engineHours: 0,
      seed: 'mw25-auction',
      yearIndex: 0,
      day: 180,
      machineId: 'M-MW',
      reservePriceCents: null,
    });
    expect(hammer.reserveMet).toBe(true);
  });

  test('negative: a reserve above the realised gross fails the hammer', () => {
    const hammer = auctionHammerWithReserve({
      bookCents: 100_000,
      condition: 50,
      engineHours: 2000,
      seed: 'mw25-auction',
      yearIndex: 0,
      day: 180,
      machineId: 'M-MW',
      reservePriceCents: Number.MAX_SAFE_INTEGER,
    });
    expect(hammer.reserveMet).toBe(false);
  });
});

describe('MW-25-17 fitted factory options raise the machine value basis', () => {
  test('positive: a priced kit increases cost basis, full-condition value and resale', () => {
    const seated = stateWithWeeder(100);
    const machine = seated.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-MW-WEEDER',
    );
    if (machine === undefined) throw new Error('missing weeder');
    const result = configureMachineToolEntry.tool.invoke(
      seated,
      { machineId: machine.machineId, options: ['guidance_rtk_kit'] },
      { catalog, seed: 'mw25-options' },
    );
    const fitted = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    const payload = dataOf(result);
    const price =
      typeof payload['optionsPriceCents'] === 'number'
        ? payload['optionsPriceCents']
        : 0;
    expect(result.code).toBe('OK');
    expect(price).toBeGreaterThan(0);
    expect(fitted?.purchaseCostCents ?? 0).toBeGreaterThan(
      machine.purchaseCostCents ?? 0,
    );
    expect(fitted?.fullConditionValueCents ?? 0).toBeGreaterThan(
      machine.fullConditionValueCents ?? 0,
    );
    expect(fitted?.resaleValueCents ?? 0).toBeGreaterThan(
      realisticResaleValueCents(machine, machine.condition),
    );
  });

  test('negative: an unknown option is refused with no value-basis change', () => {
    const seated = stateWithWeeder(100);
    const machine = seated.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-MW-WEEDER',
    );
    if (machine === undefined) throw new Error('missing weeder');
    const result = configureMachineToolEntry.tool.invoke(
      seated,
      { machineId: machine.machineId, options: ['not_an_option'] },
      { catalog, seed: 'mw25-options-reject' },
    );
    expect(result.code).not.toBe('OK');
    const unchanged = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(unchanged?.purchaseCostCents).toBe(machine.purchaseCostCents);
  });
});
