import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  collateralRows,
  dedupeWarnings,
  deliveryBookings,
  futuresMarks,
  insuranceAph,
  navResidual,
} from '../src/game/integrity-plan.ts';

function record(
  kind: string,
  id: string,
  fields?: EntityRecordView['fields'],
): EntityRecordView {
  return { kind, id, ...(fields === undefined ? {} : { fields }) };
}

describe('navResidual', () => {
  test('requires assets, liabilities and NAV together', () => {
    expect(navResidual(undefined)).toBeUndefined();
    expect(navResidual({})).toBeUndefined();
    expect(
      navResidual({ assetsCents: 1_000, liabilitiesCents: 400 }),
    ).toBeUndefined();
    expect(navResidual({ assetsCents: 1_000, navCents: 600 })).toBeUndefined();
    expect(
      navResidual({ liabilitiesCents: 400, navCents: 600 }),
    ).toBeUndefined();
  });

  test('passes when the residual is within one cent', () => {
    expect(
      navResidual({
        assetsCents: 1_000,
        liabilitiesCents: 400,
        navCents: 600,
      }),
    ).toEqual({
      assetsCents: 1_000,
      liabilitiesCents: 400,
      navCents: 600,
      residualCents: 0,
      ok: true,
    });
    expect(
      navResidual({
        assetsCents: 1_000,
        liabilitiesCents: 400,
        navCents: 599,
      })?.ok,
    ).toBe(true);
  });

  test('fails when the residual exceeds one cent', () => {
    const nav = navResidual({
      assetsCents: 1_000,
      liabilitiesCents: 400,
      navCents: 500,
    });
    expect(nav?.residualCents).toBe(100);
    expect(nav?.ok).toBe(false);
  });
});

describe('collateralRows', () => {
  test('derives a ratio only when value and lien are both present', () => {
    const rows = collateralRows([
      record('collateral', 'C-1', {
        valueCents: 100_000,
        lienCents: 50_000,
      }),
      record('loan', 'L-1', { balanceCents: 20_000 }),
      record('field', 'F-1', { acres: 40 }),
    ]);
    expect(rows.map((row) => row.id)).toEqual(['C-1', 'L-1']);
    expect(rows[0]?.ratio).toBe(0.5);
    expect(rows[1]?.lienCents).toBe(20_000);
    expect(rows[1]?.ratio).toBeUndefined();
  });

  test('keeps a value-only asset without inventing a lien', () => {
    expect(
      collateralRows([
        record('machine', 'M-1', { collateralValueCents: 80_000 }),
      ]),
    ).toEqual([{ id: 'M-1', kind: 'machine', valueCents: 80_000 }]);
  });
});

describe('insuranceAph', () => {
  test('reads APH, coverage, indemnity and status from a policy', () => {
    expect(
      insuranceAph([
        record('insurance_policy', 'P-1', {
          aph: 180,
          coverageCents: 500_000,
          indemnityEstimateCents: 12_000,
          status: 'active',
        }),
        record('machine', 'M-1', { hours: 4 }),
      ]),
    ).toEqual([
      {
        id: 'P-1',
        aph: 180,
        coverageCents: 500_000,
        indemnityCents: 12_000,
        status: 'active',
      },
    ]);
  });

  test('does not read a coverage level as coverage cents', () => {
    const [policy] = insuranceAph([
      record('policy', 'P-2', { coverageLevel: 0.75 }),
    ]);
    expect(policy?.coverageCents).toBeUndefined();
  });
});

describe('futuresMarks', () => {
  test('maps mark, floor, margin and a liquidation risk flag', () => {
    const rows = futuresMarks([
      record('position', 'FP-1', {
        markCents: 450,
        maintenanceFloorCents: 300,
        marginBalanceCents: 250,
        marginCallRisk: true,
      }),
      record('machine', 'M-1', { hours: 4 }),
    ]);
    expect(rows).toEqual([
      {
        id: 'FP-1',
        markCents: 450,
        floorCents: 300,
        marginCents: 250,
        liquidationRisk: true,
      },
    ]);
  });

  test('keeps an explicit false risk flag', () => {
    expect(
      futuresMarks([
        record('futures_position', 'FP-2', { marginCallRisk: false }),
      ])[0]?.liquidationRisk,
    ).toBe(false);
  });
});

describe('deliveryBookings', () => {
  test('keeps delivery-like records and maps their queue fields', () => {
    const rows = deliveryBookings([
      record('delivery_booking', 'D-1', {
        status: 'scheduled',
        dueDay: 12,
        remainingUnits: 500,
        nextAction: 'haul_grain',
      }),
      record('contract', 'K-1', {
        status: 'open',
        deliveryDay: 20,
        shortfallQuantity: 120,
      }),
      record('field', 'F-1', { dueDay: 3 }),
    ]);
    expect(rows.map((row) => row.id)).toEqual(['D-1', 'K-1']);
    expect(rows[0]).toEqual({
      id: 'D-1',
      status: 'scheduled',
      dueDay: 12,
      remainingUnits: 500,
      nextAction: 'haul_grain',
    });
    expect(rows[1]).toEqual({
      id: 'K-1',
      status: 'open',
      dueDay: 20,
      remainingUnits: 120,
    });
  });

  test('labels a missing status instead of guessing one', () => {
    expect(deliveryBookings([record('ticket', 'T-1')])).toEqual([
      { id: 'T-1', status: 'not reported' },
    ]);
  });
});

describe('dedupeWarnings', () => {
  test('emits one warning per id shared across kinds', () => {
    const warnings = dedupeWarnings([
      record('lot', 'X-1'),
      record('ticket', 'X-1'),
      record('lot', 'X-1'),
      record('lot', 'L-2'),
    ]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('X-1');
    expect(warnings[0]).toContain('lot');
    expect(warnings[0]).toContain('ticket');
  });

  test('ignores ids repeated within a single kind', () => {
    expect(
      dedupeWarnings([record('lot', 'X-1'), record('lot', 'X-1')]),
    ).toEqual([]);
  });
});
