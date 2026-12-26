import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { freshnessState } from '../src/components/game/farm-desk.tsx';
import { buildEntityOptions } from '../src/game/entity-options.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#entity-options]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: { day: 5, phase: 'morning', tick: 7 },
    fields: [],
    herds: [],
    housings: [],
    workOrders: [],
    machines: [],
    workers: [],
    crops: [],
    products: [],
    livestock: [],
    records: [],
    inventory: [],
    desks: {},
    ...overrides,
  } as unknown as TurnContext;
}

describe('r13 field options carry legality and commitment', () => {
  test('disables an untrafficable field with the engine reason', () => {
    const options = buildEntityOptions(
      context({
        fields: [
          {
            fieldId: 'F-001',
            acres: 40,
            trafficable: false,
            trafficabilityReason: 'saturated',
          },
        ],
      }),
    );
    expect(options['fieldId']?.[0]?.disabled).toBe(true);
    expect(options['fieldId']?.[0]?.detail).toContain(
      'not trafficable now: saturated',
    );
  });

  test('names open work orders committed to a field', () => {
    const options = buildEntityOptions(
      context({
        fields: [{ fieldId: 'F-001', acres: 40, trafficable: true }],
        workOrders: [
          { id: 'WO-1', fieldId: 'F-001', status: 'queued' },
          { id: 'WO-2', fieldId: 'F-001', status: 'complete' },
        ],
      }),
    );
    expect(options['fieldId']?.[0]?.detail).toContain('1 open work order');
    expect(options['fieldId']?.[0]?.disabled).toBeUndefined();
  });
});

describe('r13 option-source catalogues', () => {
  test('publishes training systems and perennial crops', () => {
    const options = buildEntityOptions(
      context({
        desks: {
          catalogues: {
            trainingSystems: [
              { id: 'pergola', yieldFactor: 1.15, costFactor: 1.18 },
            ],
            perennialCrops: [
              { id: 'apple', label: 'Apple orchard', bearingAgeYears: 4 },
            ],
          },
        },
      }),
    );
    expect(options['trainingSystem']?.[0]?.value).toBe('pergola');
    expect(options['trainingSystem']?.[0]?.detail).toContain('yield ×1.15');
    expect(options['training_system']?.[0]?.value).toBe('pergola');
    expect(options['cropId']?.map((entry) => entry.value)).toEqual(['apple']);
    expect(options['cropId']?.[0]?.label).toBe('Apple orchard');
  });

  test('merges published security controls into controlId', () => {
    const options = buildEntityOptions(
      context({
        desks: {
          catalogues: {
            securityControls: [
              {
                id: 'alarm',
                label: 'Perimeter alarm',
                costCents: 260_000,
                coverage: 0.28,
                powerRequired: true,
                persistenceDays: 365,
              },
            ],
          },
        },
      }),
    );
    expect(options['controlId']?.[0]?.value).toBe('alarm');
    expect(options['controlId']?.[0]?.group).toBe('Security controls');
    expect(options['controlId']?.[0]?.detail).toContain('coverage 28%');
  });

  test('adds outlet-matrix outlets with capacity to destinations', () => {
    const options = buildEntityOptions(
      context({
        desks: {
          sales: {
            elevator: {
              slots: [
                {
                  elevatorId: 'EL-1',
                  slotId: 'S-1',
                  day: 5,
                  capacityUnits: 1000,
                  availableUnits: 500,
                },
              ],
            },
            outletMatrix: [
              {
                lotId: 'LOT-1',
                channelId: 'CH-1',
                name: 'Northside Mill',
                channelType: 'mill',
                unit: 'bu',
                premiumPct: 3,
                effectivePremiumPct: 2.5,
                netCentsPerUnit: 520,
                dailyCapacityUnits: 600,
                remainingCapacity: 450,
                acceptedGrades: ['1'],
                gradeAccepted: true,
                gateSatisfied: true,
                enablingTool: 'sell_grain',
              },
            ],
          },
        },
      }),
    );
    const dest = options['dest'] ?? [];
    expect(dest.map((entry) => entry.value)).toEqual(['EL-1', 'CH-1']);
    expect(dest[1]?.label).toBe('Northside Mill');
    expect(dest[1]?.detail).toContain('450 of 600 bu/day open');
  });

  test('labels beneficial options with targets and efficacy', () => {
    const options = buildEntityOptions(
      context({
        desks: {
          beneficials: {
            profiles: [
              {
                id: 'ladybeetle',
                name: 'Lady beetle',
                targetPestIds: ['aphid'],
                targetKind: 'pest',
                efficacy: 0.6,
                costCentsPerAcre: 1_200,
                persistenceDays: 7,
              },
            ],
          },
        },
      }),
    );
    expect(options['beneficialId']?.[0]?.detail).toContain('targets aphid');
    expect(options['beneficialId']?.[0]?.detail).toContain('efficacy 60%');
  });
});

describe('r13 freshness tick comparison', () => {
  test('reads stale when the tick moved inside the same phase', () => {
    const state = freshnessState(
      context({
        session: { day: 5, phase: 'morning', tick: 8 },
        builtAt: { day: 5, phase: 'morning', tick: 7 },
      }),
    );
    expect(state.stale).toBe(true);
    expect(state.label).toContain('the farm has moved since');
  });

  test('stays live when the session does not publish a tick', () => {
    const state = freshnessState(
      context({
        session: { day: 5, phase: 'morning' },
        builtAt: { day: 5, phase: 'morning', tick: 7 },
      }),
    );
    expect(state.stale).toBe(false);
  });
});
