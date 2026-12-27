/** Round-239 agent-2 sweep: insurance plan publishes the claim window and refusal reason. */
import { describe, expect, test } from 'bun:test';
import { claimCauses, insurancePlan } from '../src/game/insurance-plan.ts';

const policy = {
  id: 'POL-1',
  kind: 'insurance',
  fields: { cropId: 'corn', insuredAcres: 100, coverageLevel: 0.8 },
};

describe('claim window in the insurance plan', () => {
  test('shows the notice window after the loss', () => {
    const plan = insurancePlan({
      policy,
      acres: 50,
      cause: claimCauses[0],
      claimNoticeDays: 3,
    });
    const line = plan.lines.find((entry) => entry.label === 'Claim window');
    expect(line?.value).toBe('3 days after the loss');
    expect(line?.tone).toBe('info');
  });

  test('states the refusal reason when the claim missed the window', () => {
    const plan = insurancePlan({
      policy,
      acres: 50,
      cause: claimCauses[0],
      claimNoticeDays: 3,
      claimNoticeMet: false,
      claimTimelinessReason: 'Reported 5 days after the loss (3-day window).',
    });
    const line = plan.lines.find((entry) => entry.label === 'Claim window');
    expect(line?.tone).toBe('danger');
    expect(plan.warnings).toContain(
      'Reported 5 days after the loss (3-day window).',
    );
  });
});
