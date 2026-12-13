import { describe, expect, test } from 'bun:test';
import { taskWageEstimate, workerChoices } from '../src/game/worker-plan.ts';

describe('worker plan', () => {
  test('maps crew records and availability flags', () => {
    const crew = workerChoices([
      {
        workerId: 'W-1',
        name: 'Alex',
        role: 'hand',
        skill: 4,
        wageCentsPerHour: 1_800,
        fatigue: 35,
        injured: true,
      },
      { id: 'W-2', fatigue: 80, timeOffDays: 2 },
    ]);
    expect(crew[0]?.id).toBe('W-1');
    expect(crew[0]?.flags).toEqual(['injured']);
    expect(crew[1]?.name).toBe('W-2');
    expect(crew[1]?.flags).toEqual(['leave 2d']);
    expect(crew[1]?.wageCentsPerHour).toBe(0);
  });

  test('estimates base wage and warns about overtime and fatigue', () => {
    const worker = {
      id: 'W-1',
      name: 'Alex',
      wageCentsPerHour: 2_000,
      fatigue: 75,
      flags: [],
    };
    const estimate = taskWageEstimate(worker, 10);
    expect(estimate.baseCents).toBe(20_000);
    expect(estimate.overtime).toBe(true);
    expect(estimate.warnings).toContain('overtime may apply above 8 hours');
    expect(estimate.warnings).toContain(
      'fatigued: hours may be capped or refused',
    );
  });

  test('handles a missing worker', () => {
    expect(taskWageEstimate(undefined, 4).baseCents).toBe(0);
  });
});
