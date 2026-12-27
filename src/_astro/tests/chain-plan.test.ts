import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  breakPlan,
  buildChainListing,
  buildChains,
  coincidentOrigins,
  complaintBreakPlan,
  complaintChainHops,
  inspectHop,
  NO_TRACKED_LINK,
} from '../src/game/chain-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#chain-plan]]
const records: EntityRecordView[] = [
  {
    kind: 'machine',
    id: 'M-1',
    label: 'Tractor',
    fields: { severity: 'high', day: 12 },
  },
  {
    kind: 'workOrder',
    id: 'WO-1',
    fields: {
      status: 'paused_machine',
      day: 10,
      enablingTool: 'repair_machine',
    },
    carriers: [
      { field: 'machineId', targetId: 'M-1' },
      { field: 'fieldId', targetId: 'F-1' },
    ],
  },
  {
    kind: 'field',
    id: 'F-1',
    carriers: [{ field: 'lotId', targetId: 'LOT-1' }],
  },
  { kind: 'lot', id: 'LOT-1', label: 'Grain lot' },
];

describe('chain plan', () => {
  test('returns the pre-slice origin total beside a capped list', () => {
    const listing = buildChainListing(
      [
        { kind: 'field', id: 'F-1', carriers: [{ field: 'lotId', targetId: 'L-1' }] },
        { kind: 'lot', id: 'L-1' },
        { kind: 'field', id: 'F-2', carriers: [{ field: 'lotId', targetId: 'L-2' }] },
        { kind: 'lot', id: 'L-2' },
        { kind: 'field', id: 'F-3', carriers: [{ field: 'lotId', targetId: 'L-3' }] },
        { kind: 'lot', id: 'L-3' },
      ],
      { limit: 1 },
    );
    expect(listing.chains).toHaveLength(1);
    expect(listing.total).toBe(3);
  });

  test('draws a hop only from a persisted carrier, never from a shared day', () => {
    const chains = buildChains([
      { kind: 'machine', id: 'M-1', fields: { severity: 'high', day: 7 } },
      { kind: 'herd', id: 'H-1', fields: { severity: 'high', day: 7 } },
    ]);
    expect(chains).toEqual([]);
    expect(NO_TRACKED_LINK).toContain('does not track a link');
  });

  test('starts at the upstream origin and keeps the carrier field and reader', () => {
    const chains = buildChains(records);
    expect(chains).toHaveLength(1);
    const chain = chains[0];
    expect(chain?.originId).toBe('WO-1');
    expect(chain?.hops.map((hop) => `${hop.fromId}->${hop.toId}`)).toEqual([
      'WO-1->M-1',
      'WO-1->F-1',
      'F-1->LOT-1',
    ]);
    expect(chain?.hops[0]?.carrierField).toBe('machineId');
    expect(chain?.hops[0]?.readerLabel).toBe('Tractor');
    expect(chain?.affected).toEqual([
      { kind: 'field', ids: ['F-1'] },
      { kind: 'lot', ids: ['LOT-1'] },
      { kind: 'machine', ids: ['M-1'] },
    ]);
    expect(chain?.symptomIds).toEqual(['M-1', 'WO-1']);
    expect(chain?.terminalIds).toEqual(['LOT-1', 'M-1']);
    expect(chain?.crossesYear).toBe(false);
  });

  test('inspector reads severity and day verbatim and says when absent', () => {
    const chain = buildChains(records)[0];
    expect(chain).toBeDefined();
    if (chain === undefined) return;
    const first = inspectHop(chain, chain.hops[0]?.id ?? '');
    expect(first?.hop.carrierField).toBe('machineId');
    expect(first?.hop.firstDay).toBe(10);
    expect(first?.hop.severityAtSource).toBeUndefined();
    expect(first?.hop.severityAtTarget).toBe('high');
    expect(first?.stopAction).toBe('repair_machine');

    const second = inspectHop(chain, chain.hops[1]?.id ?? '');
    expect(second?.hop.severityAtTarget).toBeUndefined();
    expect(second?.stopAction).toBe('repair_machine');
  });

  test('a break stops its own branch and names the residual alternate path', () => {
    const diamond: EntityRecordView[] = [
      {
        kind: 'origin',
        id: 'O',
        carriers: [
          { field: 'aId', targetId: 'A' },
          { field: 'bId', targetId: 'B' },
        ],
      },
      { kind: 'branch', id: 'A', carriers: [{ field: 'cId', targetId: 'C' }] },
      { kind: 'branch', id: 'B', carriers: [{ field: 'cId', targetId: 'C' }] },
      { kind: 'end', id: 'C' },
    ];
    const chain = buildChains(diamond)[0];
    expect(chain).toBeDefined();
    if (chain === undefined) return;
    const plan = breakPlan(chain, 'A/cId/C');
    expect(plan.stoppedHopIds).toEqual(['A/cId/C']);
    expect(plan.continuingHopIds).toEqual(['B/cId/C', 'O/aId/A', 'O/bId/B']);
    expect(plan.residualIds).toEqual(['C']);
    expect(plan.stopActionUnpublished).toBe(true);
  });

  test('keeps a cyclic carrier set instead of dropping it', () => {
    const chains = buildChains([
      { kind: 'a', id: 'A', carriers: [{ field: 'bId', targetId: 'B' }] },
      { kind: 'b', id: 'B', carriers: [{ field: 'aId', targetId: 'A' }] },
    ]);
    expect(chains).toHaveLength(1);
    expect(chains[0]?.originId).toBe('A');
    expect(chains[0]?.cycleOrigin).toBe(true);
    expect(chains[0]?.hops.map((hop) => hop.id)).toEqual([
      'A/bId/B',
      'B/aId/A',
    ]);
  });

  test('caps the hop count and says the map was cut', () => {
    const chain = buildChains(
      [
        { kind: 'a', id: 'A', carriers: [{ field: 'bId', targetId: 'B' }] },
        { kind: 'b', id: 'B', carriers: [{ field: 'cId', targetId: 'C' }] },
        { kind: 'c', id: 'C', carriers: [{ field: 'dId', targetId: 'D' }] },
      ],
      { maxHops: 2 },
    )[0];
    expect(chain?.hops).toHaveLength(2);
    expect(chain?.truncated).toBe(true);
  });

  test('names coincident origins on the same day as separate chains', () => {
    const chains = buildChains([
      {
        kind: 'herd',
        id: 'H-1',
        fields: { day: 4, severity: 'high' },
        carriers: [{ field: 'penId', targetId: 'P-1' }],
      },
      { kind: 'pen', id: 'P-1' },
      {
        kind: 'machine',
        id: 'M-1',
        fields: { day: 4, severity: 'high' },
        carriers: [{ field: 'fieldId', targetId: 'F-1' }],
      },
      { kind: 'field', id: 'F-1' },
    ]);
    expect(chains).toHaveLength(2);
    expect(coincidentOrigins(chains)).toEqual([
      { day: 4, originIds: ['H-1', 'M-1'] },
    ]);
  });

  test('keeps a carrier whose target record is gone as an unresolved node', () => {
    const chains = buildChains([
      {
        kind: 'lot',
        id: 'LOT-2',
        carriers: [{ field: 'provenanceLotId', targetId: 'LOT-1' }],
      },
    ]);
    expect(chains[0]?.hops[0]).toMatchObject({
      fromId: 'LOT-2',
      toId: 'LOT-1',
      carrierField: 'provenanceLotId',
      readerId: 'LOT-1',
    });
    expect(chains[0]?.affected).toEqual([
      { kind: 'unresolved', ids: ['LOT-1'] },
    ]);
    expect(chains[0]?.terminalIds).toEqual(['LOT-1']);
  });

  test('marks a chain whose stamps cross the year boundary', () => {
    const chains = buildChains(
      [
        {
          kind: 'lot',
          id: 'LOT-1',
          fields: { yearIndex: 0 },
          carriers: [{ field: 'provenanceLotId', targetId: 'LOT-0' }],
        },
        { kind: 'lot', id: 'LOT-0', fields: { yearIndex: 2 } },
      ],
      { currentYearIndex: 2 },
    );
    expect(chains[0]?.crossesYear).toBe(true);
  });

  test('reads complaint hops from the persisted notice ids only', () => {
    const hops = complaintChainHops({
      standing: {
        complaintChain: [
          {
            id: 'NOTICE-SPRAY-DRIFT-WO-1-N-1',
            code: 'SPRAY_DRIFT_COMPLAINT',
            kind: 'drift',
            source: 'spray',
            neighbourId: 'N-1',
            day: 12,
            yearIndex: 1,
            standingDelta: -18,
          },
          {
            id: 'NOTICE-COMPLAINT-2',
            code: 'COMMUNITY_COMPLAINT',
            kind: 'odour',
            source: 'event',
            neighbourId: 'N-1',
            day: 20,
            yearIndex: 1,
            standingDelta: -12,
          },
          { code: 'COMMUNITY_COMPLAINT', kind: 'noise' },
        ],
      },
    });
    expect(hops).toHaveLength(2);
    expect(hops[0]).toEqual({
      carrierId: 'NOTICE-SPRAY-DRIFT-WO-1-N-1',
      from: 'spray drift',
      to: 'N-1',
      cause: 'drift',
      code: 'SPRAY_DRIFT_COMPLAINT',
      day: 12,
      yearIndex: 1,
      standingDelta: -18,
    });
    expect(complaintChainHops({})).toEqual([]);
  });

  test('a complaint break stops its hop and leaves the neighbour complaint running', () => {
    const hops = complaintChainHops({
      standing: {
        complaintChain: [
          {
            id: 'NOTICE-A',
            kind: 'drift',
            source: 'spray',
            neighbourId: 'N-1',
            day: 12,
          },
          {
            id: 'NOTICE-B',
            kind: 'odour',
            source: 'event',
            neighbourId: 'N-1',
            day: 20,
          },
        ],
      },
    });
    const plan = complaintBreakPlan(hops, 'NOTICE-A');
    expect(plan?.stoppedHopIds).toEqual(['NOTICE-A']);
    expect(plan?.continuingHopIds).toEqual(['NOTICE-B']);
    expect(plan?.residualUnpublished).toBe(true);
    expect(plan?.actionUnpublished).toBe(true);
    expect(complaintBreakPlan(hops, 'NOTICE-MISSING')).toBeUndefined();
  });
});
