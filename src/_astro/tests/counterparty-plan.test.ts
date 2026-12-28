import { describe, expect, test } from 'bun:test';
import {
  bandFor,
  counterparties,
  counterpartyCauses,
  counterpartyGroups,
  counterpartyHistory,
  counterpartyPlan,
} from '../src/game/counterparty-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#counterparty-plan]]
describe('counterparty directory', () => {
  test('keeps counterparty kinds and maps published fields', () => {
    const rows = counterparties(
      [
        {
          kind: 'neighbour',
          id: 'NPC-1',
          fields: { standing: 62, band: 'friendly', reputationScore: 70 },
        },
        {
          kind: 'landlord',
          id: 'LAND-1',
          fields: { role: 'landlord', blacklisted: true },
        },
        { kind: 'buyer', id: 'BUY-1', fields: { score: 44 } },
        { kind: 'foodBank', id: 'FB-1' },
        { kind: 'elevator', id: 'EL-1' },
        { kind: 'field', id: 'F-1', fields: { standing: 5 } },
      ],
      {},
    );
    expect(rows.map((row) => row.id)).toEqual([
      'NPC-1',
      'LAND-1',
      'BUY-1',
      'FB-1',
      'EL-1',
    ]);
    expect(rows.find((row) => row.id === 'NPC-1')).toEqual({
      id: 'NPC-1',
      kind: 'neighbour',
      standing: 62,
      band: 'friendly',
      reputationScore: 70,
    });
    expect(rows.find((row) => row.id === 'LAND-1')?.blacklisted).toBe(true);
    expect(rows.some((row) => row.id === 'F-1')).toBe(false);
  });

  test('dedupes by id and fills missing fields', () => {
    const rows = counterparties(
      [
        {
          kind: 'neighbour',
          id: 'NPC-1',
          fields: { standing: 50 },
        },
        {
          kind: 'neighbour',
          id: 'NPC-1',
          fields: { band: 'neutral' },
        },
      ],
      {},
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({
      id: 'NPC-1',
      kind: 'neighbour',
      standing: 50,
      band: 'neutral',
    });
  });

  test('adds community reputation, regulator and coop facts', () => {
    const rows = counterparties(
      [{ kind: 'neighbour', id: 'NPC-1', fields: { standing: 50 } }],
      {
        reputation: [
          { counterpartyId: 'NPC-1', score: 80, band: 'good' },
          { counterpartyId: 'NPC-2', score: 20, band: 'watch' },
        ],
        regulatorStanding: {
          id: 'REG-1',
          score: 55,
          band: 'neutral',
          openViolations: 2,
        },
        coop: { id: 'COOP-1', equityCents: 5000 },
      },
    );
    expect(rows.filter((row) => row.id === 'NPC-1')).toHaveLength(1);
    const neighbour = rows.find((row) => row.id === 'NPC-1');
    expect(neighbour?.band).toBe('good');
    expect(neighbour?.reputationScore).toBe(80);
    expect(rows.find((row) => row.id === 'NPC-2')?.reputationScore).toBe(20);
    expect(rows.find((row) => row.id === 'REG-1')?.standing).toBe(55);
    expect(rows.find((row) => row.id === 'COOP-1')?.role).toBe('coop');
  });

  test('reads scalar community facts', () => {
    const rows = counterparties([], {
      reputation: 72,
      regulatorStanding: 'good',
      coop: true,
    });
    expect(
      rows.find((row) => row.id === 'community:reputation')?.reputationScore,
    ).toBe(72);
    expect(
      rows.find((row) => row.id === 'community:regulatorStanding')?.band,
    ).toBe('good');
    expect(rows.find((row) => row.id === 'community:coop')?.blacklisted).toBe(
      true,
    );
  });

  test('bounds the directory to forty rows', () => {
    const records = Array.from({ length: 50 }, (_, index) => ({
      kind: 'neighbour',
      id: `NPC-${index}`,
    }));
    expect(counterparties(records, {})).toHaveLength(40);
  });
});

describe('counterparty history', () => {
  test('keeps records that link or mention the id', () => {
    const history = counterpartyHistory(
      [
        {
          kind: 'complaint',
          id: 'EV-1',
          links: ['NPC-1'],
          detail: 'Late delivery',
          fields: { day: 5 },
        },
        {
          kind: 'note',
          id: 'EV-2',
          label: 'Called about NPC-1',
          fields: { day: 7 },
        },
        {
          kind: 'payment',
          id: 'EV-3',
          detail: 'Paid Hansen',
          fields: { day: 8, counterpartyId: 'NPC-1' },
        },
        {
          kind: 'neighbour',
          id: 'NPC-1',
          detail: 'The counterparty itself',
        },
        { kind: 'note', id: 'EV-4', detail: 'Unrelated' },
      ],
      'NPC-1',
    );
    expect(history).toEqual([
      { day: 5, text: 'Late delivery' },
      { day: 7, text: 'Called about NPC-1' },
      { day: 8, text: 'Paid Hansen' },
    ]);
  });

  test('bounds history to twelve rows', () => {
    const records = Array.from({ length: 20 }, (_, index) => ({
      kind: 'note',
      id: `EV-${index}`,
      links: ['NPC-1'],
      detail: `Event ${index}`,
    }));
    expect(counterpartyHistory(records, 'NPC-1')).toHaveLength(12);
  });
});

describe('counterparty plan', () => {
  test('warns when standing is missing', () => {
    const plan = counterpartyPlan({ id: 'BUY-1', kind: 'buyer' });
    expect(plan.lines.find((line) => line.label === 'Standing')?.value).toBe(
      'not reported',
    );
    expect(plan.warnings.some((warning) => /no standing/i.test(warning))).toBe(
      true,
    );
  });

  test('warns about blacklist and low standing', () => {
    const plan = counterpartyPlan({
      id: 'LAND-1',
      kind: 'landlord',
      standing: 10,
      blacklisted: true,
    });
    expect(plan.lines.find((line) => line.label === 'Band')?.value).toBe(
      'hostile',
    );
    expect(plan.warnings.some((warning) => /blacklisted/i.test(warning))).toBe(
      true,
    );
    expect(
      plan.warnings.some((warning) => /standing is low/i.test(warning)),
    ).toBe(true);
  });

  test('lists contract and payment due fields', () => {
    const plan = counterpartyPlan({
      id: 'BUY-1',
      kind: 'buyer',
      standing: 70,
      fields: { paymentDueCents: 12_000, contractEndDay: 30 },
    });
    expect(plan.lines.some((line) => line.label === 'Payment Due Cents')).toBe(
      true,
    );
    expect(plan.lines.some((line) => line.label === 'Contract End Day')).toBe(
      true,
    );
    expect(
      plan.warnings.some((warning) => /payment due cents/i.test(warning)),
    ).toBe(true);
  });

  test('labels a missing counterparty', () => {
    expect(counterpartyPlan(undefined).warnings).toEqual([
      'No counterparty selected.',
    ]);
  });
});

describe('counterparty groups', () => {
  test('groups by role and falls back to kind', () => {
    const rows = counterparties(
      [
        {
          kind: 'neighbour',
          id: 'NPC-1',
          fields: { role: 'neighbour' },
        },
        { kind: 'neighbour', id: 'NPC-2' },
        { kind: 'buyer', id: 'BUY-1', fields: { role: 'buyer' } },
      ],
      {},
    );
    const groups = counterpartyGroups(rows);
    expect(groups.map((group) => group.kind)).toEqual(['buyer', 'neighbour']);
    expect(
      groups
        .find((group) => group.kind === 'neighbour')
        ?.rows.map((row) => row.id),
    ).toEqual(['NPC-1', 'NPC-2']);
  });

  test('maps scores to the published bands', () => {
    expect(bandFor(90)).toBe('ally');
    expect(bandFor(70)).toBe('friendly');
    expect(bandFor(50)).toBe('neutral');
    expect(bandFor(20)).toBe('strained');
    expect(bandFor(5)).toBe('hostile');
  });
});

describe('community neighbour rows', () => {
  test('keeps the specific neighbour kind and standing', () => {
    const rows = counterparties(
      [{ id: 'N-1', kind: 'neighbour', label: 'Orchard Ridge' }],
      {
        neighbours: [
          {
            id: 'N-1',
            name: 'Orchard Ridge',
            kind: 'orchard',
            standing: 72,
            distanceKm: 1.2,
            bearing: 'east',
            sensitiveCrop: true,
          },
        ],
      },
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.kind).toBe('orchard');
    expect(rows[0]?.role).toBe('orchard');
    expect(rows[0]?.standing).toBe(72);
  });
});

describe('counterparty reputation detail', () => {
  test('carries the latest cause, day and counts from the reputation slice', () => {
    const rows = counterparties([], {
      reputation: [
        {
          counterpartyId: 'NPC-1',
          score: 40,
          band: 'neutral',
          lastReason: 'forward contract defaulted',
          lastUpdateDay: 12,
          defaults: 1,
          violations: 2,
        },
      ],
    });
    expect(rows[0]).toEqual({
      id: 'NPC-1',
      kind: 'community',
      role: 'reputation',
      band: 'neutral',
      reputationScore: 40,
      lastCause: 'forward contract defaulted',
      lastCauseDay: 12,
      defaults: 1,
      violations: 2,
    });
  });

  test('plans the latest cause and only non-zero counts', () => {
    const plan = counterpartyPlan({
      id: 'NPC-1',
      kind: 'neighbour',
      lastCause: 'sale settled',
      lastCauseDay: 9,
      defaults: 1,
      violations: 0,
    });
    expect(
      plan.lines.find((line) => line.label === 'Last standing cause')?.value,
    ).toBe('sale settled (day 9)');
    expect(plan.lines.some((line) => line.label === 'Defaults')).toBe(true);
    expect(plan.lines.some((line) => line.label === 'Violations')).toBe(false);
  });
});

describe('counterparty causes', () => {
  const community = {
    standing: {
      complaintChain: [
        {
          id: 'C-1',
          kind: 'drift',
          neighbourId: 'NPC-1',
          day: 4,
          standingDelta: -6,
        },
        {
          id: 'C-2',
          kind: 'odour',
          neighbourId: 'NPC-2',
          day: 5,
          standingDelta: -3,
        },
        { id: 'C-3', kind: 'noise', day: 6, standingDelta: -2 },
      ],
    },
    neighbours: [
      {
        id: 'NPC-1',
        donationHistory: [
          { day: 8, standingGain: 2, amountCents: 1_500 },
          { day: 2, standingGain: 1 },
        ],
      },
    ],
    reputation: [
      {
        counterpartyId: 'NPC-1',
        lastReason: 'sale settled',
        lastUpdateDay: 9,
      },
      { counterpartyId: 'NPC-1', lastReason: 'no history', lastUpdateDay: 1 },
    ],
  };

  test('merges complaint, donation and reputation causes in day order', () => {
    expect(counterpartyCauses(community, 'NPC-1')).toEqual([
      {
        day: 2,
        kind: 'donation',
        delta: 1,
        source: 'donation',
        detail: 'amount not published · standing only, not added to the score',
      },
      { day: 4, kind: 'drift', delta: -6, source: 'complaint' },
      {
        day: 8,
        kind: 'donation',
        delta: 2,
        source: 'donation',
        detail: '$15.00 · standing only, not added to the score',
      },
      { day: 9, kind: 'sale settled', source: 'reputation' },
    ]);
  });

  test('names the receipt and destination on a donation cause', () => {
    const causes = counterpartyCauses(
      {
        neighbours: [
          {
            id: 'NPC-1',
            name: 'Acre & Co',
            donationHistory: [
              {
                day: 5,
                yearIndex: 0,
                standingGain: 2,
                transferId: 'DON-7',
                lotId: 'LOT-9',
                destinationName: 'Acre & Co',
                quantity: 120,
                amountCents: 2_400,
              },
            ],
          },
        ],
      },
      'NPC-1',
    );
    expect(causes[0]?.detail).toContain('receipt DON-7');
    expect(causes[0]?.detail).toContain('lot LOT-9');
    expect(causes[0]?.detail).toContain('to Acre & Co');
    expect(causes[0]?.detail).toContain('120 units');
  });

  test('never attributes an unnamed notice to a counterparty', () => {
    expect(counterpartyCauses(community, 'NPC-3')).toEqual([]);
  });
});
