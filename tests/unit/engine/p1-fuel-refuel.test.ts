/** P1 fuel integrity: refuel reports the cost it posts and the reserve floor. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { FUEL_TANK_RESERVE_L } from '../../../src/farmbench/engine/machinery.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p1-fuel-refuel]]
describe('P1 fuel settlement', () => {
  test('a yard refuel reports the posted book cost, not zero', async () => {
    const run = await createRun({ seed: 'p1-fuel-yard' });
    const session = createSession(run);
    const truck = session.run.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'grain_truck_25t',
    );
    expect(truck).toBeDefined();
    if (truck === undefined) return;
    const drained = createSession({
      ...run,
      state: {
        ...run.state,
        machinery: {
          machines: run.state.machinery.machines.map((candidate) =>
            candidate.machineId === truck.machineId
              ? { ...candidate, fuelTankL: 0 }
              : candidate,
          ),
        },
      },
    });
    const cashBefore = drained.run.state.finance.cashCents;
    const result = await invokeTool(drained, 'refuel', {
      machineId: truck.machineId,
      litres: 40,
      source: 'yard',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['costCents']).toBeGreaterThan(0);
    expect(data['consumedBookCents']).toBe(data['costCents']);
    expect(data['fuelReserveL']).toBe(FUEL_TANK_RESERVE_L);
    const posting = drained.run.state.ledger.postings.find(
      (entry) => entry.id === data['ledgerPostingId'],
    );
    expect(posting).toBeDefined();
    expect(
      posting?.entries.find((entry) => entry.accountId === 'fuel_expense')
        ?.amountCents,
    ).toBe(data['costCents'] as number);
    expect(drained.run.state.finance.cashCents).toBe(cashBefore);
    assertLedgerBalanced(drained.run.state.ledger);
  });

  test('a pump refuel reports its effective price and usable reserve', async () => {
    const run = await createRun({ seed: 'p1-fuel-pump' });
    const machine = run.state.machinery.machines[0];
    expect(machine).toBeDefined();
    if (machine === undefined) return;
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        machinery: {
          machines: run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, fuelTankL: 0 }
              : candidate,
          ),
        },
      },
    });
    const result = await invokeTool(session, 'refuel', {
      machineId: machine.machineId,
      litres: 20,
      source: 'pump',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['effectiveCentsPerL']).toBeGreaterThan(0);
    expect(data['fuelReserveL']).toBe(FUEL_TANK_RESERVE_L);
    expect(data['usableL']).toBeGreaterThanOrEqual(0);
  });
});
