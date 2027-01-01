/** P0 observation exposure: per-persona sales/valuation slices and sell-side levers. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { SALES_SLICE_CHAR_BUDGET } from '../../../src/farmbench/engine/observe-views-slices.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#p0-observation-exposure]]
const base = await createRun({ seed: 'p0-observation-exposure' });

/**
 * Builds a state with every sales seam cleared, so one persona slice can be
 * asserted without the bounded-slice budget pruning it away.
 */
function isolatedSalesState(patch: Record<string, unknown>): FarmState {
  return {
    ...base.state,
    inventory: [],
    reputation: { counterparties: {} },
    land: {
      parcels: base.state.land.parcels.map((parcel) => ({
        ...parcel,
        tenure: 'leased' as const,
      })),
    },
    structures: [],
    machinery: { ...base.state.machinery, machines: [] },
    apiary: [],
    scheduled: base.state.scheduled.filter(
      (item) => item.kind !== 'limit_order',
    ),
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

describe('per-persona sales observation slices', () => {
  test('grain lots expose quality, wet-holding, mycotoxin and payable quote', () => {
    const lot = {
      id: 'LOT-CORN',
      productId: 'corn',
      quantity: 120,
      unit: 'bu',
      valueCents: 60_000,
      grade: 'US No. 2',
      moisturePct: 18,
      testWeight: 54,
      wetHoldingHours: 30,
      wetHoldingLimitHours: 48,
      harvestReport: { proteinPct: 9.2, phiViolated: true },
    } as FarmState['inventory'][number];
    const observation = buildObservation(
      isolatedSalesState({ inventory: [lot], market, reputation }),
    );
    const row = observation.sales?.saleableLots?.[0];
    expect(row).toMatchObject({
      lotId: 'LOT-CORN',
      grade: 'US No. 2',
      proteinPct: 9.2,
      testWeightLbPerBu: 54,
      moisturePct: 18,
      phiViolated: true,
      wetHoldingHours: 30,
      wetHoldingLimitHours: 48,
      enablingTool: 'haul_load',
    });
    expect(row?.basePriceCentsPerUnit).toBe(500);
    expect(row?.gradeDiscountRate).toBeGreaterThan(0);
    expect(row?.buyerStandingMultiplier).toBeGreaterThan(1);
    expect(row?.netQuoteCentsPerUnit).toBeGreaterThan(0);
    expect(row?.mycotoxinRiskIndex).toBeGreaterThan(0);
    expect(typeof row?.sampleGradeSuspected).toBe('boolean');
    expect(row?.moistureDiscountCents).not.toBeNull();
    expect(row?.projectedMoisturePct).not.toBeNull();
  });

  test('futures and option positions expose marks, margin and unrealized P&L', () => {
    const observation = buildObservation(
      isolatedSalesState({
        market: {
          ...market,
          positions: [
            {
              id: 'FUT-1',
              crop: 'corn',
              expiryDay: 200,
              expiryYearIndex: 0,
              quantityBu: 100,
              side: 'short' as const,
              entryPriceCents: 480,
              marginCents: 5_000,
            },
          ],
        },
        options: {
          positions: [
            {
              id: 'OPT-1',
              underlyingCropId: 'corn',
              kind: 'call' as const,
              side: 'long' as const,
              quantity: 10,
              unit: 'bu',
              strikeCentsPerUnit: 500,
              premiumCentsPerUnit: 20,
              openedYearIndex: 0,
              openedDay: 10,
              expiresYearIndex: 0,
              expiresDay: 300,
              status: 'open' as const,
            },
          ],
        },
      }),
    );
    expect(observation.sales?.marketPositions?.futures[0]).toMatchObject({
      id: 'FUT-1',
      markCents: expect.any(Number),
      marginAssetCents: expect.any(Number),
      expiryDay: 200,
      expiryYearIndex: 0,
      enablingTool: 'close_position',
      rollEnablingTool: 'roll_futures',
    });
    expect(observation.sales?.marketPositions?.options[0]).toMatchObject({
      id: 'OPT-1',
      markPriceCents: 500,
      enablingTool: 'settle_option',
    });
  });

  test('parked limit orders expose their engine crossing quote', () => {
    const limitOrder = {
      id: 'LO-1',
      kind: 'limit_order',
      productId: 'corn',
      quantity: 50,
      amountCents: 450,
      dueDay: 150,
      dueYearIndex: 0,
    } as FarmState['scheduled'][number];
    const observation = buildObservation(
      isolatedSalesState({
        market,
        scheduled: [limitOrder],
        // The badge mirrors the Night fill, which needs a saleable lot: an
        // order with no lot cannot cross, however good the market close is.
        inventory: [
          {
            id: 'L-CORN',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 50_000,
            moisturePct: 14,
          },
        ],
      }),
    );
    expect(observation.sales?.parkedOrders?.[0]).toMatchObject({
      id: 'LO-1',
      orderType: 'limit',
      limitCents: 450,
      engineQuoteCents: 490,
      crossing: true,
      fillsAt: 'night_close',
      enablingTool: 'place_limit_order',
    });
  });

  test('auction listings expose reserve, book basis and hammer estimate', () => {
    const templateMachine = base.state.machinery.machines[0];
    if (templateMachine === undefined)
      throw new Error('base run has no machine');
    const machineId = templateMachine.machineId;
    const observation = buildObservation(
      isolatedSalesState({
        machinery: {
          ...base.state.machinery,
          machines: [{ ...templateMachine, machineId }],
        },
        machineAuctions: [
          {
            id: 'MA-1',
            machineId,
            reservePriceCents: 10_000,
            status: 'open',
            listedYearIndex: 0,
            listedDay: 1,
          },
        ],
      }),
    );
    expect(observation.sales?.auctions?.machines[0]).toMatchObject({
      listingId: 'MA-1',
      reserveCents: 10_000,
      bookCents: expect.any(Number),
      grossEstimateCents: expect.any(Number),
      reserveMet: expect.any(Boolean),
      enablingTool: 'settle_machine_auction',
    });
  });

  test('F49-03: failed and relisted machine listings stay visible with relist guidance', () => {
    const templateMachine = base.state.machinery.machines[0];
    if (templateMachine === undefined)
      throw new Error('base run has no machine');
    const machineId = templateMachine.machineId;
    for (const status of ['not_sold', 'relisted'] as const) {
      const observation = buildObservation(
        isolatedSalesState({
          machinery: {
            ...base.state.machinery,
            machines: [{ ...templateMachine, machineId }],
          },
          machineAuctions: [
            {
              id: 'MA-FAILED',
              machineId,
              reservePriceCents: 10_000,
              status,
              listedYearIndex: 0,
              listedDay: 1,
              relistCostCents: 7_500,
            },
          ],
        }),
      );
      expect(observation.sales?.auctions?.machines[0]).toMatchObject({
        listingId: 'MA-FAILED',
        status,
        relistCostCents: 7_500,
        enablingTool:
          status === 'not_sold'
            ? 'relist_machine_auction'
            : 'settle_machine_auction',
      });
    }
  });

  test('land auctions expose reserve and parcel cost basis', () => {
    const parcelId = base.state.land.parcels[0]?.parcelId ?? 'P-1';
    const observation = buildObservation(
      isolatedSalesState({
        landAuctions: {
          lots: [
            {
              id: 'LA-1',
              parcelId,
              kind: 'sale',
              acres: 10,
              openingBidCents: 50_000,
              reservePriceCents: 60_000,
              opensYearIndex: 0,
              opensDay: 1,
              closesYearIndex: 0,
              closesDay: 60,
              status: 'open',
            },
          ],
        },
      }),
    );
    expect(observation.sales?.auctions?.land[0]).toMatchObject({
      lotId: 'LA-1',
      reserveCents: 60_000,
      enablingTool: 'bid_on_land_auction',
    });
  });

  test('owned parcels, structures and machines expose quotes and basis', () => {
    const observation = buildObservation(
      isolatedSalesState({
        land: {
          parcels: [
            {
              parcelId: 'P-OWN',
              acres: 5,
              soilClass: 'loam',
              tenure: 'owned',
              annualRentCents: null,
              marketValueCents: 500_000,
            },
          ],
        },
        structures: [
          {
            id: 'STRUCT-1',
            name: 'Barn',
            capacity: 100,
            capacityUnit: 'head',
            condition: 80,
            resaleValueCents: 250_000,
          },
        ],
        machinery: {
          ...base.state.machinery,
          machines: [base.state.machinery.machines[0]].filter(Boolean),
        },
      }),
    );
    expect(observation.sales?.assetSales?.parcels[0]).toMatchObject({
      parcelId: 'P-OWN',
      quoteCents: 500_000,
      enablingTool: 'sell_land',
    });
    expect(observation.sales?.assetSales?.structures[0]?.id).toBe('STRUCT-1');
    expect(
      observation.sales?.assetSales?.machines[0]?.quoteCents,
    ).toBeGreaterThan(0);
  });

  test('cull candidacy exposes class, months late and read quote', () => {
    const template = base.state.livestock[0];
    if (template === undefined) throw new Error('base run has no herd');
    const observation = buildObservation(
      isolatedSalesState({
        livestock: [
          {
            ...template,
            id: 'HERD-CULL',
            speciesId: 'dairy_cow',
            head: 4,
            breeding: {
              status: 'open' as const,
              daysBred: 0,
              species: 'cow' as const,
            },
            daysOpen: 150,
          },
        ],
      }),
    );
    expect(observation.sales?.culls?.[0]).toMatchObject({
      herdId: 'HERD-CULL',
      cullClass: 'dairy_cow',
      enablingTool: 'manage_livestock action:sell',
    });
    expect(observation.sales?.culls?.[0]?.monthsLate).toBeGreaterThan(0);
    expect(
      observation.sales?.culls?.[0]?.readQuoteCentsPerHead,
    ).toBeGreaterThan(0);
  });

  test('deadstock disposal exposes the condition-derived deadline', () => {
    const template = base.state.livestock[0];
    if (template === undefined) throw new Error('base run has no herd');
    const observation = buildObservation(
      isolatedSalesState({
        livestock: [
          {
            ...template,
            id: 'HERD-DEAD',
            movements: [
              {
                id: 'MOVE-1',
                kind: 'death' as const,
                yearIndex: 0,
                day: 100,
                head: 1,
              },
            ],
          },
        ],
      }),
    );
    expect(observation.sales?.disposal?.[0]).toMatchObject({
      herdId: 'HERD-DEAD',
      deadlineHours: expect.any(Number),
      enablingTool: 'husbandry_task action:dispose',
    });
  });

  test('certifications, IP lots and chain duty gaps expose status', () => {
    const observation = buildObservation(
      isolatedSalesState({
        inventory: [
          {
            id: 'LOT-IP',
            productId: 'corn',
            quantity: 5,
            unit: 'bu',
            valueCents: 2_500,
            programmeId: 'malting-barley',
          } as FarmState['inventory'][number],
        ],
        extendedSystems: {
          certifications: {
            applications: [
              {
                id: 'CERT-1',
                certificationId: 'organic',
                status: 'certified',
                startedAt: base.state.clock,
                acres: 10,
                feeCents: 100,
                recordCount: 3,
              },
            ],
          },
        },
        chainAudit: {
          records: [
            {
              id: 'CHAIN-1',
              chainId: 'crop-season',
              dutyId: 'plant',
              status: 'complete',
              yearIndex: 0,
              day: 1,
            },
          ],
        },
      }),
    );
    expect(observation.sales?.credentials?.certifications[0]?.id).toBe(
      'CERT-1',
    );
    expect(observation.sales?.credentials?.identityPreserved[0]?.lotId).toBe(
      'LOT-IP',
    );
    expect(observation.sales?.credentials?.chain?.complete).toBe(1);
    expect(observation.sales?.credentials?.chain?.missing).toBeGreaterThan(0);
    expect(observation.sales?.credentials?.chain?.outstanding).toContain(
      'soil-test',
    );
    expect(observation.sales?.credentials?.chain?.outstanding).not.toContain(
      'plant',
    );
  });

  test('buyer standing exposes bands, multipliers and fee bands', () => {
    const observation = buildObservation(isolatedSalesState({ reputation }));
    expect(observation.sales?.buyerStanding?.counterparties[0]).toMatchObject({
      counterpartyId: 'elevator',
      score: 90,
      band: 'trusted',
      priceMultiplier: expect.any(Number),
      enablingTool: 'get_market_standing',
    });
    expect(observation.sales?.buyerStanding?.feeBands.length).toBe(3);
  });

  test('metered export exposes the tariff credit quote', () => {
    const observation = buildObservation(
      isolatedSalesState({
        extendedSystems: {
          power: {
            gridUp: true,
            generatorKw: 0,
            generatorFuelL: 0,
            autoTransfer: false,
            outageDaysRemaining: 0,
            exportMeterKwh: 120,
          },
        },
      }),
    );
    expect(observation.sales?.energyExport).toMatchObject({
      exportMeterKwh: 120,
      tariffCentsPerKwh: 8,
      creditCents: 960,
      enablingTool: 'settle_power_export',
    });
  });

  test('ecosystem records expose credits and settlement enabling tool', () => {
    const observation = buildObservation(
      isolatedSalesState({
        ecosystemMarkets: {
          records: [
            {
              id: 'ECO-1',
              programId: 'carbon',
              practice: 'cover_crop',
              status: 'verified',
              acres: 10,
              startedYearIndex: 0,
              startedDay: 1,
              creditsIssued: 4,
            },
          ],
        },
      }),
    );
    expect(observation.sales?.ecosystem?.records[0]).toMatchObject({
      id: 'ECO-1',
      status: 'verified',
      creditsIssued: 4,
      enablingTool: 'settle_ecosystem_credits',
    });
    expect(observation.sales?.ecosystem?.verifiedCredits).toBe(1);
  });

  test('coop patronage exposes cash due and taxable-income basis', () => {
    const observation = buildObservation(
      isolatedSalesState({
        extendedSystems: {
          coop: { equityCents: 10_000, cashPatronageCents: 2_500 },
        },
      }),
    );
    expect(observation.sales?.coopPatronage).toMatchObject({
      cashPatronageCents: 2_500,
      taxableIncomeCents: expect.any(Number),
      enablingTool: 'get_coop_status',
    });
  });

  test('custom-hire offers expose rate, units, licence and standing', () => {
    const observation = buildObservation(
      isolatedSalesState({
        programsState: {
          applications: ['custom_offer:JOB-1:500:8:1'],
          funds: {},
        },
      }),
    );
    const posted = observation.sales?.customHire?.offers.find(
      (offer) => offer.offerId === 'JOB-1',
    );
    expect(posted).toMatchObject({
      offerId: 'JOB-1',
      rateCents: 500,
      units: 8,
      licenceRequired: true,
      enablingTool: 'record_ancillary_income',
    });
    expect(observation.sales?.customHire?.buyerStanding).toEqual(
      expect.any(Number),
    );
    expect(observation.sales?.customHire?.ancillary.phaseCapCents).toEqual(
      6000,
    );
  });
});

describe('sell-side opportunity exposure', () => {
  test('sell-side levers are published and persona-critical levers survive the bounded slice', () => {
    const state = {
      ...base.state,
      inventory: [
        {
          id: 'LOT-CORN',
          productId: 'corn',
          quantity: 10,
          unit: 'bu',
          valueCents: 5_000,
          grade: 'malting',
        } as FarmState['inventory'][number],
        {
          id: 'LOT-BYPRODUCT',
          productId: 'BYPRODUCT-STRAW',
          quantity: 20,
          unit: 'kg',
          valueCents: 1_000,
        } as FarmState['inventory'][number],
      ],
      market: { ...market, contracts: [] },
      reputation,
      ecosystemMarkets: {
        records: [
          {
            id: 'ECO-1',
            programId: 'carbon',
            practice: 'cover_crop',
            status: 'verified',
            acres: 10,
            startedYearIndex: 0,
            startedDay: 1,
            creditsIssued: 4,
          },
        ],
      },
      extendedSystems: {
        ...base.state.extendedSystems,
        certifications: {
          applications: [
            {
              id: 'CERT-1',
              certificationId: 'organic',
              status: 'certified',
              startedAt: base.state.clock,
              certifiedAt: base.state.clock,
              acres: 10,
              feeCents: 100,
              recordCount: 1,
            },
          ],
        },
        power: {
          gridUp: true,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 0,
          exportMeterKwh: 80,
        },
      },
    } as unknown as FarmState;
    const visible = visibleProfitOpportunities(state).map((item) => item.id);
    for (const id of [
      'sell_spot',
      'sell_structure',
      'sell_power_export',
      'sell_ecosystem_credits',
      'sell_forage_byproduct',
      'sell_specialty_ip',
      'sell_certified_produce',
      'sell_direct_channel',
      'sell_cull',
    ]) {
      expect(visible, id).toContain(id);
    }
    const opportunities = buildObservation(state).opportunities ?? [];
    expect(opportunities.length).toBeLessThanOrEqual(8);
    expect(
      opportunities.map((item) => item.id).some((id) => id.startsWith('sell_')),
    ).toBe(true);
    for (const item of opportunities) {
      expect(item.enablingTool).toBe(item.tool);
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.requires.length).toBeGreaterThan(0);
    }
  });
});

describe('bounded and deterministic observation payload', () => {
  test('sales slices are stable across builds and stay under the budget', () => {
    const state = isolatedSalesState({
      inventory: Array.from({ length: 20 }, (_, index) => ({
        id: `LOT-${index}`,
        productId: 'corn',
        quantity: 1,
        unit: 'bu',
        valueCents: 100,
      })),
      market,
    });
    const first = buildObservation(state);
    const second = buildObservation(state);
    expect(first.sales).toEqual(second.sales);
    expect(first.opportunities?.length).toBeLessThanOrEqual(8);
    expect(JSON.stringify(first.sales ?? {})).not.toContain('password');
    expect(JSON.stringify(first.sales ?? {})).not.toContain('secret');
    expect(JSON.stringify(first.sales ?? {}).length).toBeLessThanOrEqual(
      SALES_SLICE_CHAR_BUDGET,
    );
  });

  test('every alert with a requires hint carries an enabling tool', () => {
    const observation = buildObservation(base.state);
    for (const alert of observation.alerts) {
      if (alert.requires !== undefined) {
        expect(alert.enablingTool).toBeDefined();
      }
    }
    expect(
      observation.alerts.some((alert) => alert.enablingTool !== undefined),
    ).toBe(true);
  });
});
