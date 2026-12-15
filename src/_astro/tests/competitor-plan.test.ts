import { describe, expect, test } from 'bun:test';
import {
  BASIS_ATTRIBUTION_NOTE,
  basisPanel,
  brokerCapacityStatus,
  capacityDrawers,
  competitorRows,
  ownerCapacityAttribution,
  relativeNav,
  UNOFFICIAL_NAV_NOTE,
} from '../src/game/competitor-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#competitor-plan]]
describe('competitor rows', () => {
  test('maps neighbour and competitor records only', () => {
    const rows = competitorRows([
      {
        kind: 'competitor',
        id: 'NPC-1',
        label: 'Hansen',
        fields: { navCents: 12_000_000, standing: 62, band: 'friendly' },
      },
      {
        kind: 'neighbour',
        id: 'NPC-2',
        label: 'Orchard',
        fields: { navCents: 8_000_000 },
      },
      { kind: 'field', id: 'F-1' },
    ]);
    expect(rows).toEqual([
      {
        id: 'NPC-1',
        kind: 'competitor',
        label: 'Hansen',
        navCents: 12_000_000,
        standing: 62,
        band: 'friendly',
      },
      {
        id: 'NPC-2',
        kind: 'neighbour',
        label: 'Orchard',
        navCents: 8_000_000,
      },
    ]);
  });
});

describe('relative NAV', () => {
  const rows = competitorRows([
    {
      kind: 'competitor',
      id: 'NPC-1',
      label: 'Hansen',
      fields: { navCents: 12_000_000 },
    },
    {
      kind: 'competitor',
      id: 'NPC-2',
      fields: { navCents: 8_000_000 },
    },
    { kind: 'competitor', id: 'NPC-3' },
  ]);

  test('computes delta and ratio against the farm NAV', () => {
    const relative = relativeNav(rows, 10_000_000);
    expect(relative[0]?.deltaCents).toBe(2_000_000);
    expect(relative[0]?.ratio).toBe(1.2);
    expect(relative[1]?.deltaCents).toBe(-2_000_000);
    expect(relative[1]?.ratio).toBe(0.8);
  });

  test('always labels the comparison unofficial', () => {
    for (const myNav of [10_000_000, undefined]) {
      for (const row of relativeNav(rows, myNav)) {
        expect(row.note).toContain('unofficial');
        expect(row.note).not.toContain('score:');
      }
    }
    expect(relativeNav(rows, 10_000_000)[0]?.note).toBe(UNOFFICIAL_NAV_NOTE);
  });

  test('omits the comparison without a farm NAV', () => {
    const relative = relativeNav(rows, undefined);
    expect(relative[0]?.deltaCents).toBeUndefined();
    expect(relative[2]?.note).toContain('no neighbour NAV');
  });
});

describe('capacity drawers', () => {
  test('groups elevator, contractor and broker records by kind', () => {
    const drawers = capacityDrawers([
      {
        kind: 'elevatorSlot',
        id: 'SLOT-1',
        fields: {
          capacityUnits: 100,
          bookedUnits: 40,
          ownerId: 'NPC-1',
          day: 3,
        },
      },
      {
        kind: 'contractorBooking',
        id: 'CRW-1',
        fields: { crewDays: 6, ownerId: 'NPC-2' },
      },
      { kind: 'broker', id: 'BRK-1', fields: { availableUnits: 12 } },
      { kind: 'competitor', id: 'NPC-1', fields: {} },
    ]);
    expect(drawers.map((drawer) => drawer.kind)).toEqual([
      'elevator',
      'contractor',
      'broker',
    ]);
    expect(drawers[0]?.rows).toEqual([
      {
        id: 'SLOT-1',
        owner: 'NPC-1',
        capacity: 100,
        booked: 40,
        available: 60,
        day: 3,
      },
    ]);
    expect(drawers[1]?.rows[0]?.crewDays).toBe(6);
    expect(drawers[2]?.rows[0]?.available).toBe(12);
  });

  test('keeps farm bookings apart from pooled NPC bookings', () => {
    const drawers = capacityDrawers([
      {
        kind: 'elevatorSlot',
        id: 'SLOT-2',
        fields: {
          capacityUnits: 120,
          bookedUnits: 90,
          farmBookedUnits: 12,
          ownerId: 'NPC-2',
          day: 4,
        },
      },
    ]);
    expect(drawers[0]?.rows).toEqual([
      {
        id: 'SLOT-2',
        owner: 'NPC-2',
        capacity: 120,
        booked: 90,
        farmBooked: 12,
        playerSharePct: 10,
        available: 18,
        day: 4,
      },
    ]);
  });

  test('prefers a published availability over the derived one', () => {
    const drawers = capacityDrawers([
      {
        kind: 'elevatorSlot',
        id: 'SLOT-3',
        fields: {
          capacityUnits: 100,
          bookedUnits: 40,
          availableUnits: 3,
        },
      },
    ]);
    expect(drawers[0]?.rows[0]?.available).toBe(3);
  });

  test('returns no drawer for kinds without records', () => {
    expect(capacityDrawers([{ kind: 'field', id: 'F-1' }])).toEqual([]);
  });
});

describe('basis panel', () => {
  test('reads basis quotes by buyer', () => {
    const rows = basisPanel([
      {
        kind: 'basisQuote',
        id: 'BQ-1',
        fields: { buyerId: 'EL-1', basisCents: -35, status: 'quote' },
      },
      { kind: 'basis', id: 'BQ-2', label: 'Co-op', fields: {} },
      { kind: 'field', id: 'F-1', fields: {} },
    ]);
    expect(rows).toEqual([
      {
        id: 'BQ-1',
        buyer: 'EL-1',
        basisCents: -35,
        status: 'quote',
      },
      { id: 'BQ-2', buyer: 'Co-op' },
    ]);
  });

  test('never credits one neighbour with a basis move', () => {
    expect(BASIS_ATTRIBUTION_NOTE).toContain('Attribution not reported');
    expect(BASIS_ATTRIBUTION_NOTE).toContain('aggregate');
  });
});

describe('capacity attribution', () => {
  test('flags owner shares declared above the pooled booked total', () => {
    const attribution = ownerCapacityAttribution(
      [
        { bookedUnits: 1750 },
        { bookedUnits: 1000 },
        { bookedUnits: 2750 },
        { bookedUnits: 500 },
      ],
      5000,
    );
    expect(attribution.declaredUnits).toBe(6000);
    expect(attribution.pooledUnits).toBe(5000);
    expect(attribution.oversubscribed).toBe(true);
    expect(attribution.note).toContain('fully claimed');
  });

  test('labels owner shares as declared percentages when the pool covers them', () => {
    const attribution = ownerCapacityAttribution([{ bookedUnits: 1000 }], 5000);
    expect(attribution.oversubscribed).toBe(false);
    expect(attribution.note).toContain('not booked units');
  });

  test('reports broker capacity as not modelled without broker records', () => {
    expect(brokerCapacityStatus([]).modelled).toBe(false);
    expect(brokerCapacityStatus([]).label).toContain('not modelled');
    const drawers = capacityDrawers([
      { kind: 'broker', id: 'BRK-1', fields: { availableUnits: 12 } },
    ]);
    expect(brokerCapacityStatus(drawers).modelled).toBe(true);
  });
});
