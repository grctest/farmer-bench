import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  attributeLosses,
  attributionSummary,
  fieldIdOf,
  harvestLots,
  lossFactors,
} from '../src/game/harvest-attribution.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#harvest-attribution]]
function record(
  kind: string,
  id: string,
  fields?: Readonly<Record<string, string | number | boolean>>,
  links?: readonly string[],
): EntityRecordView {
  return {
    kind,
    id,
    ...(fields === undefined ? {} : { fields }),
    ...(links === undefined ? {} : { links }),
  };
}

describe('fieldIdOf', () => {
  test('prefers a field-like key in fields', () => {
    expect(fieldIdOf(record('lot', 'L-1', { fieldId: 'F-1' }))).toBe('F-1');
    expect(fieldIdOf(record('lot', 'L-2', { paddock_id: 'P-1' }))).toBe('P-1');
  });

  test('reads a field id from links', () => {
    expect(fieldIdOf(record('harvestLot', 'L-1', undefined, ['F-1']))).toBe(
      'F-1',
    );
    expect(
      fieldIdOf(record('harvestLot', 'L-2', undefined, ['P-9', 'F-2'])),
    ).toBe('F-2');
    expect(
      fieldIdOf(record('harvestLot', 'L-3', undefined, ['field:F-3'])),
    ).toBe('F-3');
  });

  test('returns nothing when no field is referenced', () => {
    expect(fieldIdOf(record('inventory', 'I-1', { quantity: 4 }))).toBe(
      undefined,
    );
  });
});

describe('harvestLots', () => {
  test('maps harvest lots and keeps only reported values', () => {
    const lots = harvestLots([
      record(
        'harvestLot',
        'L-1',
        {
          productId: 'corn',
          quantity: 120,
          unit: 'bu',
          grade: 'No. 2',
          moisturePct: 14.5,
        },
        ['F-1'],
      ),
      record('inventory', 'I-1', { productId: 'seed', quantity: 4 }),
      record('lot', 'L-2', {}),
    ]);
    expect(lots).toEqual([
      {
        id: 'L-1',
        fieldId: 'F-1',
        productId: 'corn',
        quantity: 120,
        unit: 'bu',
        grade: 'No. 2',
        moisturePct: 14.5,
      },
    ]);
  });

  test('omits absent values instead of inventing them', () => {
    const [lot] = harvestLots([
      record('output', 'O-1', { fieldId: 'F-2', quantity: 8 }),
    ]);
    expect(lot).toEqual({ id: 'O-1', fieldId: 'F-2', quantity: 8 });
    expect(lot?.productId).toBeUndefined();
    expect(lot?.grade).toBeUndefined();
  });

  test('returns nothing without harvest records', () => {
    expect(harvestLots([])).toEqual([]);
  });
});

describe('lossFactors', () => {
  test('keeps pressure factors from records linked by field key', () => {
    const factors = lossFactors(
      [
        record('pest', 'P-1', { fieldId: 'F-1', pressure: 0.4 }),
        record('disease', 'D-1', { fieldId: 'F-2', severity: 2 }),
      ],
      'F-1',
    );
    expect(factors).toEqual([
      { id: 'P-1', kind: 'pest', factor: 'pressure', value: 0.4 },
    ]);
  });

  test('links by record links and keeps severities and losses', () => {
    const factors = lossFactors(
      [
        record('weed', 'W-1', { severity: 'high', unit: 'score' }, ['F-1']),
        record('alert', 'A-1', { fieldId: 'F-1', lossPct: 12 }),
        record('wildlife', 'X-1', { fieldId: 'F-1', damageCents: 200 }),
      ],
      'F-1',
    );
    expect(factors).toEqual([
      {
        id: 'W-1',
        kind: 'weed',
        factor: 'severity',
        value: 'high',
        unit: 'score',
      },
      { id: 'A-1', kind: 'alert', factor: 'lossPct', value: 12 },
    ]);
  });

  test('reads factors from flat alert records', () => {
    expect(
      lossFactors(
        [{ kind: 'alert', id: 'A-9', fieldId: 'F-1', lossPct: 8 }],
        'F-1',
      ),
    ).toEqual([{ id: 'A-9', kind: 'alert', factor: 'lossPct', value: 8 }]);
  });

  test('adds no value when the factor value is absent', () => {
    const factors = lossFactors(
      [record('pest', 'P-1', { fieldId: 'F-1', pressure: 0 })],
      'F-1',
    );
    expect(factors[0]?.value).toBe(0);
    expect(
      lossFactors([record('pest', 'P-2', { fieldId: 'F-1' })], 'F-1'),
    ).toEqual([]);
  });

  test('counts the record itself when queried by its own id', () => {
    expect(
      lossFactors([record('pest', 'P-1', { pressure: 0.4 })], 'P-1'),
    ).toEqual([{ id: 'P-1', kind: 'pest', factor: 'pressure', value: 0.4 }]);
  });

  test('returns nothing for a blank field id', () => {
    expect(lossFactors([record('pest', 'P-1', { pressure: 1 })], '  ')).toEqual(
      [],
    );
  });
});

describe('attributeLosses', () => {
  const lots = [
    { id: 'L-1', fieldId: 'F-1', productId: 'corn', quantity: 100 },
    { id: 'L-2', fieldId: 'F-1', productId: 'corn', quantity: 40 },
    { id: 'L-3', fieldId: 'F-2', productId: 'wheat', quantity: 20 },
  ];

  test('groups lots and factors per field and sums only reported losses', () => {
    const rows = attributeLosses({
      lots,
      records: [
        record('pest', 'P-1', { fieldId: 'F-1', pressure: 0.6 }),
        record('disease', 'D-1', {
          fieldId: 'F-1',
          severity: 3,
          lossPct: 12.5,
        }),
        record('pest', 'P-2', { fieldId: 'F-2', pressure: 0.3 }),
      ],
      alerts: [{ kind: 'alert', id: 'A-1', fieldId: 'F-1', lossPct: 5 }],
    });
    const first = rows.find((row) => row.fieldId === 'F-1');
    expect(first?.lotIds).toEqual(['L-1', 'L-2']);
    expect(first?.reportedLossPct).toBe(17.5);
    expect(first?.factors.map((factor) => factor.factor)).toEqual([
      'pressure',
      'severity',
      'lossPct',
      'lossPct',
    ]);
    expect(first?.sources).toEqual(['L-1', 'L-2', 'D-1', 'A-1', 'P-1']);
    const second = rows.find((row) => row.fieldId === 'F-2');
    expect(second?.reportedLossPct).toBeUndefined();
    expect(second?.factors.map((factor) => factor.factor)).toEqual([
      'pressure',
    ]);
  });

  test('never derives a loss share from pressure alone', () => {
    const [row] = attributeLosses({
      lots: [{ id: 'L-1', fieldId: 'F-1' }],
      records: [record('pest', 'P-1', { fieldId: 'F-1', pressure: 0.9 })],
    });
    expect(row?.reportedLossPct).toBeUndefined();
  });

  test('returns nothing for empty input', () => {
    expect(attributeLosses({ lots: [] })).toEqual([]);
    expect(attributeLosses({ lots: [], records: [], alerts: [] })).toEqual([]);
  });
});

describe('attributionSummary', () => {
  test('writes one line per field with lots, factor names and loss', () => {
    const lines = attributionSummary([
      {
        fieldId: 'F-1',
        lotIds: ['L-1', 'L-2'],
        factors: [
          { id: 'P-1', kind: 'pest', factor: 'pressure', value: 0.6 },
          { id: 'D-1', kind: 'disease', factor: 'severity', value: 3 },
        ],
        reportedLossPct: 17.5,
        sources: ['L-1', 'L-2', 'P-1', 'D-1'],
      },
      {
        fieldId: 'F-2',
        lotIds: [],
        factors: [],
        sources: [],
      },
    ]);
    expect(lines).toEqual([
      'F-1: 2 lots; factors pressure, severity, reported loss ~17.5% (estimate)',
      'F-2: no lots; no factors',
    ]);
  });
});
