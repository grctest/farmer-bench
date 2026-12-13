import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  compostStatus,
  manurePlan,
  mmpStatus,
  nutrientPreview,
  setbackChecks,
  spreadWindow,
  storageGauges,
} from '../src/game/manure-plan.ts';

const record = (
  overrides: Partial<EntityRecordView> & Pick<EntityRecordView, 'kind' | 'id'>,
): EntityRecordView => ({ ...overrides });

describe('manure plan', () => {
  test('reads storage fill, days to full and overflow fine', () => {
    const [gauge] = storageGauges([
      record({
        kind: 'lagoon',
        id: 'LAG-1',
        fields: {
          storedVolume: 400,
          capacity: 500,
          unit: 'm3',
          daysToFull: 9,
          overflowFineCents: 24_000,
        },
      }),
    ]);
    expect(gauge?.fillPct).toBe(80);
    expect(gauge?.daysToFull).toBe(9);
    expect(gauge?.overflowFineCents).toBe(24_000);
    expect(gauge?.unit).toBe('m3');
  });

  test('reads MMP status and compost progress', () => {
    const records = [
      record({
        kind: 'permit',
        id: 'MMP-1',
        fields: {
          animalUnits: 420,
          animalUnitCap: 500,
          annualFeeCents: 15_000,
          deadlineDay: 30,
        },
      }),
      record({
        kind: 'compost',
        id: 'CMP-1',
        fields: { windrows: 12, turn: 2, turns: 3, curingDays: 18 },
      }),
    ];
    expect(mmpStatus(records)).toEqual({
      au: 420,
      auCap: 500,
      feeCents: 15_000,
      deadlineDay: 30,
    });
    expect(compostStatus(records)).toEqual({
      windrows: 12,
      turn: 2,
      turns: 3,
      curingDays: 18,
    });
  });

  test('nutrient preview only reports present values and labels estimates', () => {
    const rows = nutrientPreview({ tonnes: 10, n: 4, p: 2 });
    expect(rows.map((row) => row.label)).toEqual(['N', 'P2O5']);
    expect(rows[0]?.estimate).toBe(true);
    expect(rows[0]?.value).toContain('40 total');
  });

  test('setback checks compare against water and house rules', () => {
    const rows = setbackChecks({
      waterSetbackM: 20,
      houseSetbackM: 100,
    });
    expect(rows.find((row) => row.label === 'Water / well')?.status).toBe(
      'warn',
    );
    expect(rows.find((row) => row.label === 'House')?.status).toBe('ok');
  });

  test('spread window only warns from present data', () => {
    expect(spreadWindow({})).toEqual([]);
    expect(
      spreadWindow({ snowCoverCm: 5, ground_frozen: true }).join(' '),
    ).toContain('Snow cover 5 cm');
    expect(spreadWindow({ ground_frozen: true }).join(' ')).toContain(
      'Ground is frozen',
    );
  });

  test('plans a spread with storage, MMP and deadline warnings', () => {
    const plan = manurePlan({
      fieldId: 'F-1',
      acres: 40,
      tonnes: 25,
      storage: { id: 'LAG-1', kind: 'lagoon', fillPct: 95 },
      mmp: { au: 420, auCap: 500, deadlineDay: 12 },
      currentDay: 5,
      nutrients: [{ label: 'N', value: '100 total', estimate: true }],
    });
    expect(plan.lines.map((line) => line.label)).toEqual([
      'Field',
      'Acres',
      'Amount',
      'Storage fill',
      'MMP',
      'Compliance deadline',
      'N',
    ]);
    expect(plan.warnings.join(' ')).toContain('nearly full');
    expect(plan.warnings.join(' ')).toContain('within 14 days');
  });
});
