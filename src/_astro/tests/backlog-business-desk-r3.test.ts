import { describe, expect, test } from 'bun:test';
import { serviceQueue } from '../src/game/automation-plan.ts';
import { dairyHerdRows } from '../src/game/dairy-plan.ts';
import { collateralRows, loanRows, policyRows } from '../src/game/finance-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-business-desk-r3]]
describe('dairy quality join', () => {
  test('a herd row carries the published milk grade and missed-milking factor', () => {
    const rows = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow' }],
      [],
      [{ herdId: 'H-1', milkGrade: 'A', missedMilkingFactor: 0.9 }],
    );
    expect(rows[0]?.milkGrade).toBe('A');
    expect(rows[0]?.missedMilkingFactor).toBe(0.9);
  });

  test('an ungraded quality row stays null and an absent one stays undefined', () => {
    const rows = dairyHerdRows(
      [
        { id: 'H-1', speciesId: 'dairy_cow' },
        { id: 'H-2', speciesId: 'dairy_cow' },
      ],
      [],
      [{ herdId: 'H-1', milkGrade: null, missedMilkingFactor: null }],
    );
    expect(rows[0]?.milkGrade).toBeNull();
    expect(rows[0]?.missedMilkingFactor).toBeUndefined();
    expect(rows[1]?.milkGrade).toBeUndefined();
  });

  test('a published milk-grade object reads its grade word', () => {
    const rows = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow' }],
      [],
      [
        {
          herdId: 'H-1',
          milkGrade: {
            grade: 'premium',
            multiplier: 1.08,
            reasons: ['fat and protein above target'],
          },
        },
      ],
    );
    expect(rows[0]?.milkGrade).toBe('premium');
  });
});

describe('finance row labels', () => {
  const record = (kind: string, id: string, label: string) => ({
    kind,
    id,
    label,
    fields: {},
  });

  test('loans, collateral and policies carry the published record name', () => {
    const rows = [
      record('loan', 'L-1', 'Operating loan'),
      record('lien', 'C-1', 'Grain lien'),
      record('insurance_policy', 'P-1', 'Crop policy'),
    ];
    expect(loanRows(rows)[0]?.label).toBe('Operating loan');
    expect(collateralRows(rows)[0]?.label).toBe('Grain lien');
    expect(policyRows(rows)[0]?.label).toBe('Crop policy');
  });
});

describe('service queue labels', () => {
  test('a service queue row keeps the asset name when one is published', () => {
    const rows = serviceQueue([
      { id: 'M-1', label: 'Combine', fields: { serviceDueDay: 40 } },
    ]);
    expect(rows[0]?.label).toBe('Combine');
  });

  test('a record with no published name leaves the label undefined', () => {
    const rows = serviceQueue([
      { id: 'M-2', fields: { serviceDueDay: 12 } },
    ]);
    expect(rows[0]?.label).toBeUndefined();
  });
});
