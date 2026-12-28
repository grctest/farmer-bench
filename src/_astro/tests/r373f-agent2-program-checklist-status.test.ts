/** Round-373f agent-2 sweep: the program checklist carries on-file / missing statuses. */
import { describe, expect, test } from 'bun:test';
import { programPlan } from '../src/game/program-plan.ts';

describe('program checklist statuses', () => {
  test('marks evidence fields on file and defaults missing', () => {
    const withEvidence = programPlan({
      program: {
        id: 'P-1',
        kind: 'conservation_program',
        label: 'EQIP',
        fields: { auditRecord: 'filed' },
      },
    });
    expect(withEvidence.checklistStatus).toEqual([
      { label: 'Audit Record', status: 'on file' },
    ]);

    const withoutEvidence = programPlan({
      program: {
        id: 'P-2',
        kind: 'conservation_program',
        label: 'EQIP',
        fields: {},
      },
    });
    expect(withoutEvidence.checklistStatus?.every((i) => i.status === 'missing')).toBe(
      true,
    );
  });
});
