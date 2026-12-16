/** Observation completeness for herd, apiary, sales and alert slices. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { spotQuoteForLot } from '../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#observation-completeness-sales]]
const base = await createRun({ seed: 'observation-completeness-sales' });

function isolated(patch: Record<string, unknown>): FarmState {
  return {
    ...base.state,
    inventory: [],
    apiary: [],
    fields: base.state.fields.map((field) => ({
      ...field,
      cropStand: undefined,
    })),
    livestock: [],
    structures: [],
    machinery: { ...base.state.machinery, machines: [] },
    land: {
      parcels: base.state.land.parcels.map((parcel) => ({
        ...parcel,
        tenure: 'leased' as const,
      })),
    },
    scheduled: base.state.scheduled.filter(
      (item) => item.kind !== 'limit_order',
    ),
    competitors: { competitors: [], elevatorSlots: [] },
    reputation: { counterparties: {} },
    extendedSystems: { ...base.state.extendedSystems },
    ...patch,
  } as unknown as FarmState;
}

const market = { pricesCents: { corn: 500, soybean: 1_000 } };
const reputation = {
  counterparties: {
    elevator: {
      score: 90,
      defaults: 0,
      violations: 0,
      lastUpdateYearIndex: 0,
      lastUpdateDay: 1,
      lastReason: 'delivery',
    },
  },
};

describe('sales observation completeness', () => {
  test('saleable lots expose the authoritative spot quote and lot provenance', () => {
    const lot = {
      id: 'LOT-CORN',
      productId: 'corn',
      quantity: 120,
      unit: 'bu',
      valueCents: 60_000,
      grade: 'US No. 2',
      moisturePct: 18,
      testWeight: 54,
    } as FarmState['inventory'][number];
    const state = isolated({ inventory: [lot], market, reputation });
    const observation = buildObservation(state, { navCents: 0 });
    const row = observation.sales?.saleableLots?.[0];
    expect(row).toBeDefined();
    const authoritative = spotQuoteForLot(state, lot.id);
    expect(row?.spotQuoteCentsPerUnit).toBe(authoritative.priceCentsPerUnit);
    expect(row?.spotQuoteSource).toBe(authoritative.source);
    expect(row?.traceable).toBe(false);
    expect(row?.provenanceLotId).toBe('UNTRACEABLE');
  });

  test('publishes forward-contract fee bands, default markers and appeal evidence', () => {
    const state = isolated({
      extendedSystems: {
        marketSalePaths: {
          contracts: 2,
          defaults: 1,
          blacklistedBuyers: ['bad-buyer'],
        },
      },
      programsState: {
        applications: ['buyer_default:CONTRACT-1'],
        funds: {},
      },
    });
    const observation = buildObservation(state, { navCents: 0 });
    expect(observation.sales?.contracts?.feeBands.length).toBeGreaterThan(0);
    expect(observation.sales?.contracts?.defaultMarkers).toContain(
      'CONTRACT-1',
    );
    expect(observation.sales?.contracts?.blacklistedBuyers).toContain(
      'bad-buyer',
    );
    expect(observation.sales?.contracts?.appealEvidenceReady).toBe(true);
  });

  test('publishes a single buyer-terms accessor with blacklist and standing', () => {
    const state = isolated({
      extendedSystems: {
        marketSalePaths: { contracts: 0, blacklistedBuyers: ['bad-buyer'] },
      },
      reputation,
    });
    const observation = buildObservation(state, { navCents: 0 });
    expect(observation.sales?.buyerTerms?.standingBand).toBe('trusted');
    expect(observation.sales?.buyerTerms?.blacklisted).toContain('bad-buyer');
    expect(observation.sales?.buyerTerms?.priceMultiplier).toBeGreaterThan(1);
  });

  test('publishes shared elevator slots, queue and published freight/queue rates', () => {
    const competitors = {
      competitors: [],
      elevatorSlots: [
        {
          id: 'SLOT-1',
          elevatorId: 'elevator',
          day: base.state.clock.day,
          capacityUnits: 100,
          bookedUnits: 120,
          ownerId: 'farm',
        },
      ],
    };
    const observation = buildObservation(isolated({ competitors }), {
      navCents: 0,
    });
    expect(observation.sales?.elevator?.slots[0]?.slotId).toBe('SLOT-1');
    expect(observation.sales?.elevator?.capacityUnits).toBe(100);
    expect(observation.sales?.elevator?.bookedUnits).toBe(120);
    expect(observation.sales?.elevator?.freightCentsPerKm).toBeGreaterThan(0);
    expect(observation.sales?.elevator?.queueCostCentsPerHour).toBeGreaterThan(
      0,
    );
    const alert = observation.alerts.find((item) =>
      item.id.startsWith('elevator:queue:'),
    );
    expect(alert?.enablingTool).toBe('get_elevator_slots');
  });

  test('publishes marketing plan, advice signal and forecast submissions', () => {
    const observation = buildObservation(
      isolated({
        extendedSystems: {
          infoNetwork: {
            lastPriceSignal: {
              id: 'SIG-1',
              sourceId: 'analyst-1',
              topic: 'price',
              signalRef: 'signal-ref-1',
              observation: {
                sourceId: 'analyst-1',
                kind: 'analyst',
                value: 500,
                errorBand: 50,
                accuracy: 0.8,
                bias: 0,
                conflictOfInterest: false,
              },
              observedAt: { yearIndex: 0, day: 1 },
              dueAt: { yearIndex: 0, day: 1 },
              expiresYearIndex: 0,
              expiresDay: 30,
              costCents: 100,
              ownerHours: 1,
            },
          },
        },
        marketingPlan: {
          id: 'PLAN-1',
          createdYearIndex: 0,
          createdDay: 1,
          status: 'active',
          targets: [{ cropId: 'corn', plannedSharePct: 50 }],
        },
        forecasts: [
          {
            id: 'FC-1',
            topic: 'price',
            subjectId: 'corn',
            yearIndex: 0,
            day: 0,
            horizonDays: 1,
            forecastValue: 500,
          },
        ],
      }),
      { navCents: 0 },
    );
    expect(observation.sales?.marketing?.planStatus).toBe('active');
    expect(observation.sales?.marketing?.targets).toBe(1);
    expect(observation.sales?.marketing?.adviceSignal?.sourceId).toBeDefined();
    expect(observation.sales?.marketing?.forecasts[0]?.subjectId).toBe('corn');
    expect(
      observation.alerts.some((item) => item.id === 'marketing:forecast:FC-1'),
    ).toBe(true);
  });

  test('a lone basis signal is visible with its contract action', () => {
    const observation = buildObservation(
      isolated({
        marketingPlan: undefined,
        forecasts: [],
        extendedSystems: {
          infoNetwork: {
            lastPriceSignal: {
              id: 'SIG-BASIS',
              sourceId: 'analyst-1',
              topic: 'basis',
              signalRef: 'signal-ref-basis',
              observation: {
                sourceId: 'analyst-1',
                kind: 'analyst',
                value: 10,
                errorBand: 2,
                accuracy: 0.8,
                bias: 0,
                conflictOfInterest: false,
              },
              observedAt: { yearIndex: 0, day: 1 },
              dueAt: { yearIndex: 0, day: 1 },
              expiresYearIndex: 0,
              expiresDay: 30,
              costCents: 100,
              ownerHours: 1,
            },
          },
        },
      }),
      { navCents: 0 },
    );

    expect(observation.sales?.marketing?.adviceSignal?.signalRef).toBe(
      'signal-ref-basis',
    );
    expect(observation.sales?.marketing?.enablingTool).toBe(
      'sign_marketing_contract',
    );
    expect(observation.sales?.marketing?.forecasts).toEqual([]);
  });

  test('blacklist alerts are proactive and carry an enabling tool', () => {
    const state = isolated({
      extendedSystems: {
        marketSalePaths: {
          contracts: 1,
          blacklistedBuyers: ['bad-buyer'],
        },
      },
    });
    const observation = buildObservation(state, { navCents: 0 });
    const alert = observation.alerts.find(
      (item) => item.id === 'contract:blacklist:bad-buyer',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('get_market_standing');
    expect(alert?.message).toContain('appeal_contract_default');
  });
});

describe('herd and apiary observation completeness', () => {
  test('herds publish tank temperature, fly risk and reserve cover days', () => {
    const state = isolated({
      livestock: [
        {
          id: 'HERD-1',
          speciesId: 'dairy_cow',
          head: 10,
          feedReserveKg: 1000,
          tankTempC: 6,
          parasiteProgramme: { flyControlDay: base.state.clock.day - 100 },
        },
      ],
      apiary: [],
    });
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'observation-completeness-sales',
    });
    const herd = observation.herds[0]!;
    expect(herd.tankTempC).toBe(6);
    expect(herd.flyRiskBand).toBeDefined();
    expect(Number.isFinite(herd.coverDaysRemaining)).toBe(true);
    expect(herd.silageDaysRemaining).toBeGreaterThanOrEqual(0);
  });

  test('apiary publishes forage index, bloom calendar and mite dynamics', () => {
    const state = isolated({
      apiary: [
        {
          colony: {
            id: 'HIVE-1',
            healthPct: 95,
            population: 12000,
            honeyKg: 20,
            miteLevel: 0.3,
          },
          valueCents: 10000,
          miteTreatment: {
            startedAtTick: 0,
            startingMiteLevel: 0.1,
            accumulatedMiteGrowth: 0.2,
            immediateKnockdownApplied: false,
          },
        },
      ],
    });
    const observation = buildObservation(state, { navCents: 0 });
    const colony = observation.apiary?.[0];
    expect(colony).toBeDefined();
    expect(colony?.forageIndex).toBeGreaterThanOrEqual(0);
    expect(colony?.bloomCalendar?.length).toBeGreaterThan(0);
    expect(colony?.bloomCalendar?.[0]?.active).toBeTypeOf('boolean');
    expect(colony?.miteDynamics?.accumulatedMiteGrowth).toBe(0.2);
    expect(colony?.miteDynamics?.treatmentWindowOpen).toBe(true);
  });
});
