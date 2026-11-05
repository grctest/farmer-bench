import { describe, expect, test } from 'bun:test';
import {
  updateWorkerDay,
  workerAvailable,
} from '../../../src/farmbench/engine/labor.ts';
import {
  applyMachineWear,
  breakdownHazard,
  refuelTank,
  repairMachine,
  rollBreakdown,
} from '../../../src/farmbench/engine/machinery.ts';

describe('machinery', () => {
  test('wear reduces condition and accumulates hours', () => {
    const machine = {
      machineId: 'M-1',
      condition: 80,
      engineHours: 10,
      resaleValueCents: 1000,
    };
    const next = applyMachineWear(machine, { hours: 5, wearFactor: 1 });
    expect(next.engineHours).toBe(15);
    expect(next.condition).toBeLessThan(80);
    expect(next.resaleValueCents).toBeLessThan(machine.resaleValueCents);
  });

  test('repair restores condition', () => {
    const machine = {
      machineId: 'M-1',
      condition: 50,
      engineHours: 10,
      resaleValueCents: 1000,
    };
    const repaired = repairMachine(machine, 20, 100).machine;
    expect(repaired.condition).toBe(70);
    expect(repaired.resaleValueCents).toBe(1400);
  });

  test('refuel caps capacity', () => {
    expect(refuelTank(90, 20, 100)).toBe(100);
  });

  test('breakdown hazard increases with wear', () => {
    const worn = {
      machineId: 'M-1',
      condition: 40,
      engineHours: 10,
      resaleValueCents: 1000,
    };
    expect(breakdownHazard(worn, 5)).toBeGreaterThan(
      breakdownHazard({ ...worn, condition: 90 }, 5),
    );
  });

  test('breakdown rolls are stable per machine and vary by crop year', () => {
    expect(rollBreakdown('coord-test', 125, 'afternoon', 'M-001', 0.5, 0)).toBe(
      false,
    );
    expect(rollBreakdown('coord-test', 125, 'afternoon', 'M-001', 0.5, 1)).toBe(
      true,
    );
    expect(rollBreakdown('coord-test', 125, 'afternoon', 'M-001', 0.5, 1)).toBe(
      true,
    );
  });
});

describe('labor', () => {
  test('worker accrues pay and fatigue', () => {
    const worker = {
      id: 'W-1',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    };
    const next = updateWorkerDay(worker, {
      hoursWorked: 10,
      overtimeAllowed: true,
      overtimeMultiplier: 1.5,
    });
    expect(next.payAccruedCents).toBeGreaterThan(16000);
    expect(next.fatigue).toBeGreaterThan(0);
    expect(workerAvailable(next, 8)).toBe(true);
  });
});
