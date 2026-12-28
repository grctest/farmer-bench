/** Round-358g agent-2 sweep: the program enrolment preview shows the early-exit amount and permanence. */
import { describe, expect, test } from 'bun:test';
import { programPlan } from '../src/game/program-plan.ts';

describe('program early-exit preview', () => {
  test('adds early-exit and permanence lines from the program record', () => {
    const plan = programPlan({
      program: {
        id: 'CRP-1',
        kind: 'crp_contract',
        label: 'CRP contract',
        fields: { earlyExitClawbackCents: 45_000, permanenceYears: 10 },
      },
    });
    const lines = plan.lines.map((line) => `${line.label}: ${line.value}`);
    expect(
      lines.some(
        (line) => /early exit/i.test(line) && line.includes('$450.00'),
      ),
    ).toBe(true);
    expect(
      lines.some(
        (line) => /permanence/i.test(line) && line.includes('10'),
      ),
    ).toBe(true);
  });
});
