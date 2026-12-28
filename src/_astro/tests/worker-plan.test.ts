import { describe, expect, test } from 'bun:test';
import {
  skillShortfall,
  taskWageEstimate,
  workerChoices,
} from '../src/game/worker-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#worker-plan]]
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
    expect(
      estimate.warnings.some((warning) =>
        warning.includes('fatigued') &&
        warning.includes('hours may be capped or refused'),
      ),
    ).toBe(true);
  });

  test('handles a missing worker', () => {
    expect(taskWageEstimate(undefined, 4).baseCents).toBe(0);
  });
});

describe('worker hours', () => {
  test('carries published hours and specialty into the choice', () => {
    const [choice] = workerChoices([
      {
        workerId: 'W-1',
        hoursUsedToday: 6.5,
        shiftHours: 10,
        specialty: 'milker',
        qualifiedOperations: ['milking', 3],
        owner: true,
      },
    ]);
    expect(choice?.hoursToday).toBe(6.5);
    expect(choice?.shiftHours).toBe(10);
    expect(choice?.specialty).toBe('milker');
    expect(choice?.qualifiedOperations).toEqual(['milking']);
    expect(choice?.owner).toBe(true);
  });

  test('warns when planned hours pass the shift', () => {
    const worker = workerChoices([
      { workerId: 'W-1', hoursUsedToday: 8, shiftHours: 10 },
    ])[0];
    const estimate = taskWageEstimate(worker, 4);
    expect(
      estimate.warnings.some((warning) => /above the 10 h shift/.test(warning)),
    ).toBe(true);
  });

  test('names owner overtime as unpaid', () => {
    const worker = workerChoices([{ workerId: 'W-owner', owner: true }])[0];
    const estimate = taskWageEstimate(worker, 10);
    expect(
      estimate.warnings.some((warning) => /not paid/.test(warning)),
    ).toBe(true);
  });
  test('carries PPE eligibility, factor and stock onto the worker choice', () => {
    const [worker] = workerChoices([
      {
        workerId: 'W-ppe',
        ppeEligible: true,
        ppeFactor: 0.85,
        ppeStocked: true,
      },
    ]);
    expect(worker?.ppeEligible).toBe(true);
    expect(worker?.ppeFactor).toBe(0.85);
    expect(worker?.ppeStocked).toBe(true);
  });
});

describe('skill shortfall', () => {
  test('reports the missing skill against a published minimum', () => {
    expect(skillShortfall({ skill: 2 }, 3.5)).toBe(1.5);
    expect(skillShortfall({ skill: 4 }, 3.5)).toBeUndefined();
    expect(skillShortfall({ skill: 2 }, undefined)).toBeUndefined();
  });

  test('does not guess when the worker skill is not published', () => {
    expect(skillShortfall({}, 3)).toBeUndefined();
    expect(skillShortfall(undefined, 3)).toBeUndefined();
  });
});
