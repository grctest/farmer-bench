/** Round-264 agent-2 sweep: insurance plan shows the notice-window hours-left clock. */
import { describe, expect, test } from 'bun:test';
import { claimCauses, insurancePlan } from '../src/game/insurance-plan.ts';

const policy = {
  id: 'POL-1',
  kind: 'insurance',
  fields: { cropId: 'corn', insuredAcres: 100, coverageLevel: 0.8 },
};

describe('claim notice window hours clock', () => {
  test('shows hours left in the notice window', () => {
    const plan = insurancePlan({
      policy,
      acres: 50,
      cause: claimCauses[0],
      claimNoticeHoursLeft: 48,
    });
    const line = plan.lines.find((entry) => entry.label === 'Notice clock');
    expect(line?.value).toBe('48 h left');
    expect(line?.tone).toBe('warning');
  });

  test('an expired window reads zero hours left and danger', () => {
    const plan = insurancePlan({
      policy,
      acres: 50,
      cause: claimCauses[0],
      claimNoticeHoursLeft: 0,
    });
    const line = plan.lines.find((entry) => entry.label === 'Notice clock');
    expect(line?.value).toBe('0 h left');
    expect(line?.tone).toBe('danger');
  });
});
