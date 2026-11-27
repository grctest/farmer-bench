/** Machinery. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  updateWorkerDay,
  workerAvailable,
} from '../../../src/farmbench/engine/labor.ts';
import {
  applyMachineWear,
  breakdownHazard,
  machineWorkRateFactor,
  refuelTank,
  repairMachine,
  rollBreakdown,
} from '../../../src/farmbench/engine/machinery.ts';

// @lat: [[unit-engine#Engine unit tests#machinery]]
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
    expect(repaired.resaleValueCents).toBe(1048);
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

  test('machine work rate slows by condition band', () => {
    expect(machineWorkRateFactor(100)).toBe(1);
    expect(machineWorkRateFactor(70)).toBe(1);
    expect(machineWorkRateFactor(55)).toBeCloseTo(0.85, 12);
    expect(machineWorkRateFactor(40)).toBe(0.8);
    // Below the published grounding floor a machine cannot work at all.
    expect(machineWorkRateFactor(20)).toBe(0);
  });

  test('zero operating hours have no breakdown risk', () => {
    const machine = {
      machineId: 'M-1',
      condition: 40,
      engineHours: 10,
      resaleValueCents: 1000,
    };
    expect(breakdownHazard(machine, 0)).toBe(0);
  });

  test('rejects invalid operating hours', () => {
    const machine = {
      machineId: 'M-1',
      condition: 40,
      engineHours: 10,
      resaleValueCents: 1000,
    };
    expect(() => breakdownHazard(machine, -1)).toThrow(
      'operating hours must be a non-negative finite number',
    );
    expect(() => breakdownHazard(machine, Number.NaN)).toThrow(
      'operating hours must be a non-negative finite number',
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

// @lat: [[unit-engine#Engine unit tests#labor]]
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

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyMachineWear).not.toBeAny();
expectTypeOf(breakdownHazard).not.toBeAny();
expectTypeOf(machineWorkRateFactor).not.toBeAny();
expectTypeOf(refuelTank).not.toBeAny();
expectTypeOf(repairMachine).not.toBeAny();
expectTypeOf(rollBreakdown).not.toBeAny();
expectTypeOf(updateWorkerDay).not.toBeAny();
expectTypeOf(workerAvailable).not.toBeAny();
