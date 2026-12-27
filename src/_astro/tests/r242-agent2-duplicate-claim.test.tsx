/** Round-242 agent-2 sweep: insurance plan exposes the duplicate-claim state. */
import { describe, expect, test } from 'bun:test';
import { claimCauses, insurancePlan } from '../src/game/insurance-plan.ts';

describe('insurance plan duplicate claim state', () => {
  test('exposes the filed claim key and value', () => {
    const plan = insurancePlan({
      policy: {
        id: 'POL-1',
        kind: 'insurance',
        fields: {
          cropId: 'corn',
          insuredAcres: 100,
          claimReportedDay: 10,
          claimLossDay: 9,
        },
      },
      acres: 10,
      cause: claimCauses[0],
    });
    expect(plan.duplicateClaim).toEqual({
      key: 'claimReportedDay',
      value: '10',
    });
    expect(
      plan.warnings.some((warning) => warning.startsWith('Already filed')),
    ).toBe(true);
  });

  test('is absent when no claim is recorded', () => {
    const plan = insurancePlan({
      policy: {
        id: 'POL-1',
        kind: 'insurance',
        fields: { cropId: 'corn', insuredAcres: 100 },
      },
      acres: 10,
      cause: claimCauses[0],
    });
    expect(plan.duplicateClaim).toBeUndefined();
  });
});
