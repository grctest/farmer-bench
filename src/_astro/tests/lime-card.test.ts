import { describe, expect, test } from 'bun:test';
import type { MachineView } from '../src/api/types.ts';
import {
  limeBuyPrefill,
  limeFieldRows,
  limeKitPrefill,
  limePrefill,
  limeSpreaderRows,
  limeTonsOnHand,
  limeVerdict,
} from '../src/components/game/lime-card.tsx';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#lime-card]]
const limeAction = {
  propertyKeys: ['field_id', 'tonsPerAcre', 'spreaderId'],
} as unknown as GameActionView;

const configureAction = {
  propertyKeys: ['machine_id', 'options'],
} as unknown as GameActionView;

const orderInputAction = {
  propertyKeys: ['product', 'quantity'],
} as unknown as GameActionView;

function machine(options: readonly string[]): MachineView {
  return {
    machineId: 'M-001',
    name: 'Lime spreader',
    condition: 100,
    resaleValueCents: 1_000_000,
    installedOptions: options,
    calibration: [
      { kind: 'tyres', lastCalibratedDayOrdinal: 10, overdue: true },
    ],
  };
}

describe('lime card projections', () => {
  test('reads the published lime advisory from a field', () => {
    const rows = limeFieldRows([
      {
        id: 'F-001',
        acres: 40,
        ph: 5.6,
        limeStale: true,
        limeStatus: 'applied',
        limeAdvice: {
          ph: 5.6,
          targetPh: 6.8,
          optimalBand: { min: 6, max: 7 },
          status: 'acidic',
          tonsPerAcre: 4.44,
          totalTons: 177.6,
          expectedPh: 6.8,
          expectedPhDelta: 1.2,
        },
      },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      fieldId: 'F-001',
      acres: 40,
      ph: 5.6,
      targetPh: 6.8,
      bandMin: 6,
      bandMax: 7,
      status: 'acidic',
      tonsPerAcre: 4.44,
      totalTons: 177.6,
      expectedPh: 6.8,
      expectedPhDelta: 1.2,
      stale: true,
      limeStatus: 'applied',
    });
  });

  test('gives a plain verdict for each pH state', () => {
    expect(limeVerdict({ fieldId: 'F', acres: 1, stale: false }).label).toBe(
      'No pH reported - run a soil test',
    );
    expect(
      limeVerdict({
        fieldId: 'F',
        acres: 1,
        ph: 5.6,
        status: 'acidic',
        stale: false,
      }).label,
    ).toBe('Acidic - lime will help');
    expect(
      limeVerdict({
        fieldId: 'F',
        acres: 1,
        ph: 6.4,
        status: 'in-band',
        stale: false,
      }).label,
    ).toBe('In band - lime is unlikely to pay');
    expect(
      limeVerdict({
        fieldId: 'F',
        acres: 1,
        ph: 7.2,
        status: 'at-ceiling',
        stale: false,
      }).label,
    ).toBe('At ceiling - cannot lime');
  });

  test('prefills the guided lime action with field, rate and spreader', () => {
    expect(
      limePrefill(
        limeAction,
        {
          fieldId: 'F-001',
          acres: 40,
          tonsPerAcre: 4.44,
          stale: false,
        },
        'M-001',
      ),
    ).toEqual({
      field_id: 'F-001',
      tonsPerAcre: 4.44,
      spreaderId: 'M-001',
    });
  });

  test('prefills the factory-option action with the kit', () => {
    expect(limeKitPrefill(configureAction, 'M-001')).toEqual({
      machine_id: 'M-001',
      options: ['lime_spreader_kit'],
    });
  });

  test('reads kit and calibration state from the machine projection', () => {
    const rows = limeSpreaderRows([
      machine(['lime_spreader_kit']),
      { ...machine([]), machineId: 'M-002', name: 'Plain spreader' },
    ]);
    expect(rows[0]?.hasKit).toBe(true);
    expect(rows[0]?.calibration).toEqual([{ kind: 'tyres', overdue: true }]);
    expect(rows[1]?.hasKit).toBe(false);
  });

  test('resolves the attached tractor by machine id', () => {
    const rows = limeSpreaderRows([
      { ...machine(['lime_spreader_kit']), attachmentId: 'M-010' },
      { ...machine([]), machineId: 'M-010', name: 'Row tractor' },
    ]);
    expect(rows[0]?.attachedTo).toBe('Row tractor');
    expect(rows[1]?.attachedTo).toBeUndefined();
  });

  test('sums lime tons on hand from the inventory projection', () => {
    expect(
      limeTonsOnHand([
        { productId: 'lime', unit: 't', quantity: 12.5 },
        { productId: 'lime', unit: 't', quantity: 2 },
        { productId: 'lime', unit: 'kg', quantity: 400 },
        { productId: 'urea', unit: 't', quantity: 3 },
      ]),
    ).toBe(14.9);
    expect(limeTonsOnHand([])).toBe(0);
  });

  test('normalises lime unit and product aliases instead of reading zero', () => {
    expect(
      limeTonsOnHand([
        { productId: 'agricultural_lime', unit: 'tonnes', quantity: 3 },
        { product: 'lime', unit: 'lbs', quantity: 4000 },
        { productId: 'lime', unit: 'kg', quantity: 500 },
      ]),
    ).toBe(5.5);
  });

  test('prefills the lime purchase action with the product', () => {
    expect(limeBuyPrefill(orderInputAction)).toEqual({
      product: 'lime',
      quantity: 1,
    });
  });
});

describe('lime age projection', () => {
  test('carries seasonsSinceApplication and stale reason from the published lime block', () => {
    const [row] = limeFieldRows([
      {
        id: 'F-1',
        acres: 40,
        lime: { seasonsSinceApplication: 3, reason: 'lime_stale_within_horizon_without_retest' },
      },
    ]);
    expect(row?.limeAgeSeasons).toBe(3);
    expect(row?.staleReason).toBe('lime_stale_within_horizon_without_retest');
  });
});
