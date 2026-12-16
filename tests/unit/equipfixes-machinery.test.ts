/** Cross-cutting equipment fixes: implement wear, valuation, maintenance, lease, repair, schema. */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  MACHINE_SERVICE_INTERVAL_HOURS,
  machineMaintenanceCostCents,
} from '../../src/farmbench/engine/machinery.ts';
import {
  createMachinerySystem,
  machineryConditionRepairProjection,
} from '../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';
import { createOperationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit#Unit test suite#equipfixes-machinery]]
const catalog = await loadCatalogBundle();
const providerSchemas = new Map(
  exportToolSchemas().map((entry) => [entry.name, entry] as const),
);

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: '7' });
}

function machineOf(state: FarmState, machineId: string) {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined) throw new Error(`missing machine ${machineId}`);
  return machine;
}

function completedSprayOrder(state: FarmState): FarmState {
  const clock = { ...state.clock, day: 200 };
  const created = createOperationWorkOrder(
    state,
    'spray',
    { fieldId: state.fields[0]?.id ?? 'F-001', acres: 40 },
    {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2,
      sprayerMachineId: 'sprayer_pull_60ft',
    },
    { equipment: catalog.equipment },
  );
  const proposed = created.state.workOrders.at(-1);
  if (proposed === undefined) throw new Error('no spray order');
  return {
    ...state,
    clock,
    workOrders: [
      {
        ...proposed,
        status: 'complete' as const,
        machineId: null,
        lastMachineId: 'utility_tractor_75',
        lastProgressTick: clock.ticks,
        lastProgressHours: 2,
      },
    ],
    machinery: {
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === 'sprayer_pull_60ft'
          ? { ...machine, calibrationDays: { sprayer: 0 } }
          : machine,
      ),
    },
  };
}

function schemaKeys(name: string): string[] {
  const entry = providerSchemas.get(name);
  if (entry === undefined) throw new Error(`no schema for ${name}`);
  return Object.keys(
    (entry.inputSchema['properties'] ?? {}) as Record<string, unknown>,
  );
}

describe('equipfixes: implement wear follows the working machine', () => {
  test('a spray order wears the attached sprayer, not only the tractor', () => {
    const state = completedSprayOrder(baseState());
    const sprayerBefore = machineOf(state, 'sprayer_pull_60ft');
    const result = createMachinerySystem().run(state, {
      completedClock: state.clock,
      seed: '7',
    });
    const sprayerAfter = machineOf(result, 'sprayer_pull_60ft');
    expect(sprayerAfter.condition).toBeLessThan(sprayerBefore.condition);
    expect(sprayerAfter.engineHours ?? 0).toBeGreaterThan(
      sprayerBefore.engineHours ?? 0,
    );
    expect(sprayerAfter.resaleValueCents).toBeLessThan(
      sprayerBefore.resaleValueCents,
    );
  });

  test('cold exposure stamps condition and resale through one canonical write', () => {
    const state = baseState();
    const clock = { ...state.clock, day: 300, phase: 'night' as const };
    const before = machineOf(state, 'sprayer_pull_60ft');
    const result = createMachinerySystem().run(state, {
      completedClock: clock,
      seed: '7',
    });
    const after = machineOf(result, 'sprayer_pull_60ft');
    expect(after.condition).toBeLessThan(before.condition);
    expect(after.resaleValueCents).toBeLessThanOrEqual(before.resaleValueCents);
    expect(after.coldExposureCount ?? 0).toBeGreaterThan(0);
  });
});

describe('equipfixes: maintenance pricing is truthful', () => {
  test('the advertised preview equals the nightly repairs debit', () => {
    const state = {
      ...baseState(),
      clock: { ...baseState().clock, phase: 'night' as const },
      machinery: {
        ...baseState().machinery,
        machines: baseState().machinery.machines.map((machine) =>
          machine.machineId === 'chisel_plow_12ft'
            ? {
                ...machine,
                condition: 60,
                engineHours: MACHINE_SERVICE_INTERVAL_HOURS + 1,
              }
            : machine,
        ),
      },
    };
    const scheduled = invoke('schedule_maintenance', state, {
      machineId: 'chisel_plow_12ft',
    });
    expect(scheduled.code).toBe('OK');
    const quoted = dataOf(scheduled)['costCents'] as number;
    expect(quoted).toBe(
      machineMaintenanceCostCents(machineOf(state, 'chisel_plow_12ft')),
    );
    const debitOf = (candidate: FarmState): number =>
      candidate.ledger.postings.reduce(
        (sum, posting) =>
          sum +
          posting.entries
            .filter(
              (line) =>
                line.accountId === 'repairs' && line.direction === 'debit',
            )
            .reduce((inner, line) => inner + line.amountCents, 0),
        0,
      );
    const settled = createMachinerySystem().run(scheduled.state, {
      completedClock: state.clock,
      seed: '7',
    });
    expect(debitOf(settled) - debitOf(state)).toBe(quoted);
  });
});

describe('equipfixes: lease and repair gates', () => {
  test('a leased machine is stamped and cannot be auctioned while leased', () => {
    const state = baseState();
    const leased = invoke('lease_machine', state, {
      equipmentId: 'roller',
    });
    expect(leased.code).toBe('OK');
    const machineId = String(dataOf(leased)['machineId']);
    const record = machineOf(leased.state, machineId);
    expect(record.leased).toBe(true);
    expect(record.leaseExpiryYearIndex).toBeTypeOf('number');
    expect(record.leaseExpiryDay).toBeTypeOf('number');
    const listed = invoke('list_machine_auction', leased.state, { machineId });
    expect(listed.code).toBe('LEASED_MACHINE');
  });

  test('a yard repair refuses an unknown operator before any state change', () => {
    const state = baseState();
    const missing = invoke('repair_machine', state, {
      machineId: 'utility_tractor_75',
      vendor: 'yard',
      workerId: 'W-not-hired',
    });
    expect(missing.code).toBe('NO_OPERATOR');
    expect(missing.state).toBe(state);
  });
});

describe('equipfixes: exported machinery schemas expose handler arguments', () => {
  test('acquisition and configuration arguments are provider-visible', () => {
    for (const key of ['options', 'optionIds', 'equipmentId']) {
      expect(schemaKeys('buy_machine')).toContain(key);
      expect(schemaKeys('lease_machine')).toContain(key);
    }
    for (const key of ['attachmentId', 'machineId', 'operation']) {
      expect(schemaKeys('configure_machine')).toContain(key);
    }
    for (const key of ['grainLotId', 'grainKg', 'proteinKg', 'mineralKg']) {
      expect(schemaKeys('mix_tmr')).toContain(key);
    }
  });
});

describe('equipfixes: machinery condition/repair projection is state-derived', () => {
  test('reads condition, downtime and repair cash from persisted state', () => {
    const state = baseState();
    const baseline = machineryConditionRepairProjection(state);
    expect(baseline.machineCount).toBe(state.machinery.machines.length);
    expect(baseline.repairCashCents).toBeGreaterThanOrEqual(0);
    const machineId = state.machinery.machines[0]?.machineId;
    expect(machineId).toBeDefined();
    const withDowntime: FarmState = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === machineId
            ? {
                ...machine,
                condition: 20,
                outOfService: true,
                readyTick: state.clock.ticks + 8,
              }
            : machine,
        ),
      },
      ledger: {
        ...state.ledger,
        postings: [
          ...state.ledger.postings,
          {
            id: 'TEST-REPAIRS-PROJECTION',
            day: state.clock.day,
            phase: state.clock.phase,
            tick: state.clock.ticks,
            memo: 'test repair posting',
            entries: [
              {
                accountId: 'repairs',
                direction: 'debit',
                amountCents: 12_345,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: 12_345,
              },
            ],
          },
        ],
      },
    };
    const projected = machineryConditionRepairProjection(withDowntime);
    expect(projected.repairCashCents).toBe(baseline.repairCashCents + 12_345);
    expect(projected.downtimeDays).toBeGreaterThanOrEqual(2);
    expect(projected.conditionPct).toBeLessThan(baseline.conditionPct);
    expect(
      projected.machines.find((row) => row.machineId === machineId)?.grounded,
    ).toBe(true);
    expect(machineryConditionRepairProjection(withDowntime)).toEqual(projected);
  });
});
