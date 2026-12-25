import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  claimCauses,
  insurancePlan,
  policyChoices,
  policyInsuredAcres,
} from '../src/game/insurance-plan.ts';
import { money } from '../src/lib/format.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#insurance-plan]]
function policy(record: EntityRecordView) {
  const choice = policyChoices([record])[0];
  if (choice === undefined) throw new Error('expected a policy choice');
  return choice;
}

describe('policy choices', () => {
  test('keeps only insurance, policy, certification and coverage records', () => {
    const choices = policyChoices([
      {
        kind: 'insurance_policy',
        id: 'POL-1',
        label: 'Hail cover',
        fields: { status: 'active', coverageCents: 500_000 },
      },
      { kind: 'loan', id: 'LN-1', fields: {} },
      { kind: 'certification', id: 'CERT-1', fields: {} },
      { kind: 'coverage_program', id: 'COV-1', fields: {} },
      { kind: 'field', id: 'F-1', fields: {} },
    ]);
    expect(choices.map((choice) => choice.id)).toEqual([
      'POL-1',
      'CERT-1',
      'COV-1',
    ]);
    expect(choices[0]?.status).toBe('active');
    expect(choices[0]?.fields['coverageCents']).toBe(500_000);
  });
});

describe('insurance plan', () => {
  test('warns when an appeal or filing deadline is within 14 days', () => {
    const plan = insurancePlan({
      policy: policy({
        kind: 'insurance_policy',
        id: 'POL-1',
        fields: { status: 'active', appealDeadlineDays: 9 },
      }),
      acres: 10,
      cause: claimCauses[0],
    });
    expect(plan.warnings.join(' ')).toContain('deadline');
    expect(plan.warnings.join(' ')).toContain('9 days');
  });

  test('warns when the policy has lapsed', () => {
    const plan = insurancePlan({
      policy: policy({
        kind: 'policy',
        id: 'POL-2',
        fields: { status: 'lapsed' },
      }),
      acres: 0,
      cause: claimCauses[0],
    });
    expect(plan.warnings.join(' ')).toContain('lapsed');
  });

  test('formats coverage in money and warns above insured acres', () => {
    const plan = insurancePlan({
      policy: policy({
        kind: 'policy',
        id: 'POL-3',
        fields: { coverageCents: 250_000, insuredAcres: 40 },
      }),
      acres: 60,
      cause: claimCauses[0],
    });
    expect(
      plan.lines.find((line) => line.label === 'Coverage')?.value,
    ).toContain(money(250_000));
    expect(plan.warnings.join(' ')).toContain('exceed insured acres');
  });

  test('asks for evidence documents when evidence fields are empty', () => {
    const plan = insurancePlan({
      policy: policy({
        kind: 'policy',
        id: 'POL-4',
        fields: { photoEvidence: '' },
      }),
      acres: 5,
      cause: claimCauses[0],
    });
    expect(plan.warnings).toContain('Collect evidence documents');
  });

  test('never presents an indemnity as a settled number', () => {
    const withoutEstimate = insurancePlan({
      policy: policy({
        kind: 'policy',
        id: 'POL-5',
        fields: { status: 'active' },
      }),
      acres: 5,
      cause: claimCauses[0],
    });
    expect(
      withoutEstimate.lines.find((entry) => entry.label === 'Indemnity')?.value,
    ).toBe('estimate at adjuster review');

    const withEstimate = insurancePlan({
      policy: policy({
        kind: 'policy',
        id: 'POL-6',
        fields: { indemnityEstimateCents: 123_400 },
      }),
      acres: 5,
      cause: claimCauses[0],
    });
    const line = withEstimate.lines.find(
      (entry) => entry.label === 'Indemnity',
    );
    expect(line?.value).toContain('estimate');
    expect(line?.value).toContain(money(123_400));
    expect(line?.value).not.toBe(money(123_400));
  });

  test('exposes the insured acreage bound for the claim form', () => {
    expect(
      policyInsuredAcres(
        policy({
          kind: 'policy',
          id: 'POL-7',
          fields: { insuredAcres: 120 },
        }),
      ),
    ).toBe(120);
    expect(
      policyInsuredAcres(
        policy({ kind: 'policy', id: 'POL-8', fields: {} }),
      ),
    ).toBeUndefined();
  });
});
