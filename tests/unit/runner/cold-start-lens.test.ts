/** Cold-start lens regressions: crop-year auto lay-up and 3-night cold-soak NAV. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';

// @lat: [[unit#Unit test suite#cold-start-lens]]
describe('cold-start machinery lens', () => {
  test('fresh seed 1 does not auto-lay-up in spring and does by the winter freeze', async () => {
    const run = await createRun({ seed: '1' });
    const system = createMachinerySystem();
    const state = run.state;
    const spring = system.run(state, {
      completedClock: { ...state.clock, day: 2, phase: 'night' },
      seed: '1',
    });
    expect(
      spring.machinery.machines.filter((m) => m.laidUp === true),
    ).toHaveLength(0);
    const winter = system.run(spring, {
      completedClock: { ...spring.clock, day: 300, phase: 'night' },
      seed: '1',
    });
    expect(winter.machinery.machines.some((m) => m.laidUp === true)).toBe(true);
  });

  test('three winter nights produce a cold-soak NAV delta: exposed loses to laid up', async () => {
    const run = await createRun({ seed: '1' });
    const base = run.state;
    const field = base.fields[0];
    const system = createMachinerySystem();
    const busyOrders =
      field === undefined
        ? []
        : base.machinery.machines.map((machine) =>
            reserveWorkOrder(
              createWorkOrder({
                id: `WO-COLD-NAV-${machine.machineId}`,
                operation: 'till',
                fieldId: field.id,
                acres: field.acres,
                plan: planOperation(
                  {
                    acres: field.acres,
                    widthM: field.widthM,
                    lengthM: field.lengthM,
                  },
                  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
                ),
                createdTick: base.clock.ticks,
              }),
              machine.machineId,
              'W-owner',
            ),
          );
    let exposed = { ...base, workOrders: busyOrders };
    let stored = {
      ...base,
      machinery: {
        machines: base.machinery.machines.map((machine) => ({
          ...machine,
          laidUp: true,
          layUpYearIndex: base.clock.yearIndex,
          layUpThroughYearIndex: base.clock.yearIndex + 1,
          layUpDay: 300,
        })),
      },
    };
    for (const day of [300, 301, 302]) {
      const clock = { ...base.clock, day, phase: 'night' as const };
      exposed = system.run(exposed, { completedClock: clock, seed: '1' });
      stored = system.run(stored, { completedClock: clock, seed: '1' });
    }
    expect(computeNav(exposed).total).toBeLessThan(computeNav(stored).total);
  });
});
