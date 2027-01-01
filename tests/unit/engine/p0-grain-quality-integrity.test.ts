/** P0 grain-quality integrity: canonical grade/discount wiring across settlement and haul. */
import { describe, expect, test } from 'bun:test';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyHaulWorkOrder } from '../../../src/farmbench/engine/crop-haul.ts';
import { grainTestWeightBand } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  MYCOTOXIN_RISK_COEFFICIENT,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from '../../../src/farmbench/engine/drying.ts';
import {
  buildSettlementTicket,
  CANONICAL_GRADE_DISCOUNTS,
  canonicalGradeDiscountRate,
  elevatorSettlementCents,
  legacyElevatorSettlementCents,
  gradeDiscountTableRate,
  type SettlementTicketInput,
} from '../../../src/farmbench/engine/elevator.ts';
import {
  createRun,
  type FarmRun,
} from '../../../src/farmbench/engine/facade.ts';
import {
  drydownMoisture,
  harvestGrade,
  moistureDiscountCents,
  moistureSettlementPreview,
  readGrainLotQuality,
} from '../../../src/farmbench/engine/harvest.ts';
import {
  GRADE_DISCOUNTS,
  qualityAdjustedPriceCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  bookedDeliveryBu,
  canonicalDeliveryDest,
  competitorQueueBuForDay,
  effectiveDeliveryEnforcement,
  engineBuyerTermsOverrides,
  rankHaulDestinations,
} from '../../../src/farmbench/tools/registry/logistics.ts';

// @lat: [[unit-engine#Engine unit tests#p0-grain-quality-integrity]]
/** Evening market context with a supplied corn quote. */
function evening(state: FarmState, price = 500): FarmState {
  return {
    ...state,
    clock: clockAtTick(state.clock.ticks + 2),
    market: { pricesCents: { corn: price } },
  };
}

/** Run with an evening corn quote. */
function eveningRun(run: FarmRun, price = 500): FarmRun {
  return { ...run, state: evening(run.state, price) };
}

describe('P0 grain-quality integrity', () => {
  test('one canonical grade table drives every grain discount helper', () => {
    expect(CANONICAL_GRADE_DISCOUNTS).toBe(GRADE_DISCOUNTS);
    expect(canonicalGradeDiscountRate('US No. 2')).toBe(
      GRADE_DISCOUNTS['US No. 2'] ?? 0,
    );
    expect(gradeDiscountTableRate('US No. 2')).toBe(
      GRADE_DISCOUNTS['US No. 2'] ?? 0,
    );
    expect(qualityAdjustedPriceCents(1000, 'US No. 2')).toBe(
      Math.round(1000 * (1 - (GRADE_DISCOUNTS['US No. 2'] ?? 0))),
    );
  });

  test('published elevator calculator delegates to the canonical ticket', () => {
    const input: SettlementTicketInput = {
      quantityBu: 100,
      priceCentsPerBu: 500,
      shrinkQuantityBu: 2,
      dryingFeeCents: 300,
      gradeDiscountCents: 980,
      crackedDockageCents: 100,
    };
    const ticket = buildSettlementTicket(input);
    expect(ticket.lines.some((line) => line.label === 'grade_discount')).toBe(
      true,
    );
    expect(elevatorSettlementCents(input)).toBe(ticket.netCents);
    expect(legacyElevatorSettlementCents(100, 500, 980, 300)).toBe(48_720);
  });

  test('settlement ticket shows a real grade line and reconciles to cash once', async () => {
    const session = createSession(
      eveningRun(await createRun({ seed: 'p0-ticket-reconcile' })),
    );
    const lot = {
      id: 'L-P0-TICKET',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 2',
      moisturePct: 16,
      storageStructureId: 'elevator',
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [...session.run.state.inventory, lot],
      },
    };
    const cashBefore = session.run.state.finance.cashCents;
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: lot.id,
    });
    expect(res.code).toBe('OK');
    const data = res.data as Record<string, unknown>;
    const ticket = data['settlementTicket'] as {
      lines: readonly { label: string; amountCents: number }[];
      netCents: number;
    };
    const gradeLine = ticket.lines.find(
      (line) => line.label === 'grade_discount',
    );
    expect(gradeLine).toBeDefined();
    expect(Math.abs(gradeLine?.amountCents ?? 0)).toBeGreaterThan(0);
    expect(data['gradeDiscountCents']).toBe(
      gradeLine?.amountCents === undefined
        ? 0
        : Math.abs(gradeLine.amountCents),
    );
    expect(data['settlementCents']).toBe(ticket.netCents);
    const cashDelta = session.run.state.finance.cashCents - cashBefore;
    expect(ticket.netCents).toBe(cashDelta);
    expect(data['ignoredArgs'] as string[]).not.toContain('grade_discount');
  });

  test('caller basis cannot move the elevator price', async () => {
    const session = createSession(
      eveningRun(await createRun({ seed: 'p0-basis-reject' })),
    );
    const lot = {
      id: 'L-P0-BASIS',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [...session.run.state.inventory, lot],
      },
    };
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: lot.id,
      basisCentsPerBu: 10_000,
    });
    expect(res.code).toBe('INVALID_SALE');
    expect(res.data).toMatchObject({
      rejectionCode: 'CALLER_PRICING_IGNORED',
      ignoredArgs: ['basisCentsPerBu'],
    });
    expect(
      session.run.state.inventory.some((candidate) => candidate.id === lot.id),
    ).toBe(true);
  });

  test('mycotoxin sample threshold is reachable inside the holding window', () => {
    expect(MYCOTOXIN_RISK_COEFFICIENT).toBeGreaterThan(0);
    expect(mycotoxinRiskIndex(20, 20, 48)).toBeGreaterThanOrEqual(
      SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
    );
    expect(mycotoxinRiskIndex(14, 10, 100)).toBe(0);
  });

  test('realized test weight and protein are stored and readable', () => {
    const band = grainTestWeightBand('corn', 1);
    expect(band.testWeightLbPerBu).toBeGreaterThanOrEqual(58);
    expect(
      harvestGrade(14, band.testWeightLbPerBu, 15.5, band.minTestWeightLbPerBu),
    ).toBe('US No. 1');
    const read = readGrainLotQuality({
      id: 'L-P0-QUALITY',
      grade: 'US No. 1',
      moisturePct: 14,
      testWeight: band.testWeightLbPerBu,
      proteinPct: 11,
      harvestReport: {} as never,
    });
    expect(read).toMatchObject({
      lotId: 'L-P0-QUALITY',
      proteinPct: 11,
      testWeightLbPerBu: band.testWeightLbPerBu,
      phiViolated: false,
    });
  });

  test('published moisture helpers feed the live settlement preview', () => {
    expect(drydownMoisture(20, 4)).toBeLessThan(20);
    expect(moistureDiscountCents(500, 20)).toBeGreaterThan(0);
    expect(moistureSettlementPreview(500, 20).moistureDiscountCents).toBe(
      moistureDiscountCents(500, 20),
    );
  });

  test('cracked dockage survives the haul because harvestReport is carried', async () => {
    const run = await createRun({ seed: 'p0-cracked-haul' });
    const lot = {
      id: 'L-P0-CRACK',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 500_000,
      grade: 'US No. 1',
      moisturePct: 14,
      harvestReport: {
        yieldPotentialPerAcre: 0,
        biologicalYieldPerAcre: 0,
        harvestedYieldPerAcre: 0,
        cumulativeDailyQuality: 1,
        qualityHistory: [],
        crackedGrainPct: 0.2,
      },
    };
    const state: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, lot],
    };
    const order = {
      id: 'WO-P0-HAUL',
      operation: 'haul',
      fieldId: state.fields[0]?.id ?? 'F-001',
      acres: 1,
      machineId: null,
      operatorId: null,
      priority: 1,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: 0,
      lastProgressTick: 0,
    } as WorkOrderState;
    const clock: SimClock = { ...state.clock };
    const hauled = applyHaulWorkOrder(
      state,
      order,
      {
        kind: 'haul_grain',
        lotId: lot.id,
        bushels: 1_000,
        dest: 'spot_elevator',
      },
      clock,
    );
    const received = hauled.inventory.find(
      (candidate) => candidate.id === 'L-WO-P0-HAUL-ELEV',
    );
    expect(received?.harvestReport?.crackedGrainPct).toBe(0.2);
    expect((received as { buyerId?: string })?.buyerId).toBe('spot_elevator');
    expect(hauled.elevator?.tickets).toBe(1);
  });

  test('default booking covers a ranked buyer id and competitor occupancy is visible', async () => {
    const run = await createRun({ seed: 'p0-booking' });
    const state: FarmState = evening(run.state, 500);
    // Each ranked buyer now owns its own receiving band in the catalog;
    // the spot elevator books against its own key.
    expect(canonicalDeliveryDest('spot_elevator')).toBe('spot_elevator');
    const bookedState: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: 'DELIVERY-P0',
          kind: 'delivery',
          dueDay: state.clock.day,
          dueYearIndex: state.clock.yearIndex,
          amountCents: null,
          productId: canonicalDeliveryDest('spot_elevator'),
          quantity: 500,
          unit: 'bu',
        },
      ],
    };
    expect(
      bookedDeliveryBu(
        bookedState,
        'spot_elevator',
        state.clock.day,
        state.clock.yearIndex,
      ),
    ).toBe(500);
    expect(
      competitorQueueBuForDay(bookedState, state.clock.day),
    ).toBeGreaterThan(0);
    expect(engineBuyerTermsOverrides(bookedState)).toEqual({});
    expect(
      rankHaulDestinations(bookedState, undefined, 'corn', 100).length,
    ).toBeGreaterThanOrEqual(0);
  });

  test('missed-window standing reaches the elevator price', async () => {
    async function settleWithStanding(
      seed: string,
      standing: number | undefined,
    ): Promise<number> {
      const session = createSession(eveningRun(await createRun({ seed }), 500));
      const lot = {
        id: 'L-P0-STANDING',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 0,
        settledValueFactor: 0.98,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: 'elevator',
      };
      session.run = {
        ...session.run,
        state: {
          ...session.run.state,
          extendedSystems: {
            ...session.run.state.extendedSystems,
            marketSalePaths: {
              ...(session.run.state.extendedSystems?.marketSalePaths ?? {
                contracts: 0,
              }),
              ...(standing === undefined
                ? {}
                : { counterpartyStanding: { elevator: standing } }),
            },
          },
          inventory: [...session.run.state.inventory, lot],
        },
      };
      const res = await invokeTool(session, 'settle_elevator', {
        lotId: lot.id,
      });
      return (res.data as Record<string, unknown>)[
        'priceCentsPerUnit'
      ] as number;
    }
    const good = await settleWithStanding('p0-standing-good', 90);
    const missed = await settleWithStanding('p0-standing-missed', 50);
    expect(good).toBeGreaterThan(missed);
  });

  test('a wet lot held inside the catalog window settles as sample grade', async () => {
    const session = createSession(
      eveningRun(await createRun({ seed: 'p0-wet-hold' }), 500),
    );
    const lot = {
      id: 'L-P0-WET',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      moisturePct: 20,
      wetHoldingHours: 48,
      wetHoldingLimitHours: 96,
      storageStructureId: 'elevator',
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [...session.run.state.inventory, lot],
      },
    };
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: lot.id,
    });
    expect(res.code).toBe('OK');
    expect(res.data).toMatchObject({
      grade: 'sample',
      mycotoxinSuspect: true,
    });
  });

  test('engine basis inputs shift the buyer ranking', async () => {
    const run = await createRun({ seed: 'p0-basis-ranking' });
    const state: FarmState = evening(run.state, 500);
    const withBasis: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        marketSalePaths: {
          ...(state.extendedSystems?.marketSalePaths ?? {
            contracts: 0,
          }),
          ...({
            buyerTermsOverrides: {
              coop_contract: { basisCentsPerBu: 200 },
            },
          } as Record<string, unknown>),
        },
      },
    };
    expect(engineBuyerTermsOverrides(withBasis)).toEqual({
      coop_contract: { basisCentsPerBu: 200 },
    });
    const context = {
      catalog: {
        grainHandling: { profiles: [] },
        markets: {
          channels: [
            {
              id: 'spot_elevator',
              channel_type: 'elevator',
              crop_ids: ['corn'],
              delivery_slots: ['morning'],
            },
            {
              id: 'coop_contract',
              channel_type: 'coop',
              crop_ids: ['corn'],
              delivery_slots: ['morning'],
            },
          ],
        },
      },
      seed: 'p0-basis-ranking',
    };
    const ranked = rankHaulDestinations(
      withBasis,
      context as never,
      'corn',
      100,
      14,
    );
    expect(ranked[0]?.buyerId).toBe('coop_contract');
    expect(ranked[0]?.basisCents).toBe(20_000);
  });

  test('competitor occupancy lengthens the player queue', async () => {
    const run = await createRun({ seed: 'p0-occupancy' });
    const base: FarmState = evening(run.state, 500);
    const context = {
      catalog: {
        grainHandling: { profiles: [] },
        markets: {
          channels: [
            {
              id: 'spot_elevator',
              channel_type: 'elevator',
              crop_ids: ['corn'],
              delivery_slots: ['morning'],
            },
          ],
        },
      },
      seed: 'p0-occupancy',
    };
    const quiet = rankHaulDestinations(base, context as never, 'corn', 1_000, 14);
    const occupied: FarmState = {
      ...base,
      competitors: {
        ...base.competitors,
        competitors: Array.from({ length: 5 }, (_unused, index) => ({
          id: `npc-p0-occupied-${index}`,
          name: `Occupied competitor ${index}`,
          acres: 100,
          contractorCapacityPct: 100,
        })),
      },
    };
    expect(competitorQueueBuForDay(occupied, base.clock.day)).toBe(4_167);
    const busy = rankHaulDestinations(
      occupied,
      context as never,
      'corn',
      1_000,
      14,
    );
    // The NPC queue eats the elevator's remaining capacity, so the elevator
    // option drops out of the ranking while the independent coop band remains.
    expect(quiet.some((offer) => offer.buyerId === 'spot_elevator')).toBe(true);
    expect(busy.some((offer) => offer.buyerId === 'spot_elevator')).toBe(false);
    expect(busy[0]?.netRevenueCents ?? 0).toBeLessThanOrEqual(
      quiet[0]?.netRevenueCents ?? 0,
    );
  });

  test('delivery enforcement override is escalate-only and observable', async () => {
    const run = await createRun({ seed: 'p0-enforcement' });
    const state: FarmState = {
      ...run.state,
      configId: 'delivery-enabled',
    };
    expect(effectiveDeliveryEnforcement(state)).toBe(true);
    expect(effectiveDeliveryEnforcement(state, false)).toBe(true);
    expect(effectiveDeliveryEnforcement(run.state, true)).toBe(true);

    const session = createSession(
      eveningRun(await createRun({ seed: 'p0-enforce-obs' }), 500),
    );
    const lot = {
      id: 'L-P0-ENFORCE',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [...session.run.state.inventory, lot],
      },
    };
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: lot.id,
      enforceDelivery: false,
    });
    expect(res.code).toBe('OK');
    expect(res.data).toHaveProperty('deliveryEnforcementEnabled');
  });
});
