/** W4 input/market regressions: real seed, refuge, quotes and honest sales. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  acceptCustomJob,
  CUSTOM_JOB_OWNER_HOURS_AVAILABLE,
  customJobOwnerHours,
  publishedCustomJobOffers,
} from '../../src/farmbench/engine/custom-job-market.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  consumeSeedInventoryForPlantOrder,
  inputMarketObservation,
  inputOrdersInTransitCents,
  REFUGE_ENABLING_TOOL,
  REQUIRED_REFUGE_PCT,
  refugeOrderGate,
  requireSeedInventoryForPlantOrder,
} from '../../src/farmbench/engine/input-market.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  activeRationingShock,
  supplyShockRationingPct,
} from '../../src/farmbench/engine/supply-shocks.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { cropSaleRedirectFor } from '../../src/farmbench/tools/registry/market-sale-redirect.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#w4-inputs]]
const catalog = await loadCatalogBundle();

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: 'w4-inputs' });
}

function stateWithSeedLot(quantity = 200): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-W4-SEED',
        productId: 'seed-corn',
        quantity,
        unit: 'seeds',
        valueCents: 20_000,
      },
    ],
  };
}

function stateWithRefugeContract(
  documents: readonly string[],
  identity?: {
    readonly refugeAcres: number;
    readonly refugeTotalAcres: number;
  },
): FarmState {
  const state = stateWithSeedLot();
  return {
    ...state,
    inventory: state.inventory.map((lot) =>
      lot.id === 'L-W4-SEED' && identity !== undefined
        ? { ...lot, specialtyIdentity: identity }
        : lot,
    ),
    extendedSystems: {
      ...state.extendedSystems,
      signedSpecialtyContracts: {
        contracts: [
          {
            id: 'SC-W4',
            programmeId: 'ip_corn',
            status: 'signed',
            signedYearIndex: state.clock.yearIndex,
            signedDay: state.clock.day,
            deliverySlot: null,
            priceBasis: null,
            documents,
            settledLotIds: [],
          },
        ],
      },
    },
  };
}

describe('w4 real seed inventory gates plant orders', () => {
  test('an active plant order with no real seed is refused with an enabling tool', () => {
    const state = buildStartingState(catalog);
    const refused = requireSeedInventoryForPlantOrder(state, {
      workOrderId: 'WO-W4',
      cropId: 'corn',
      seedUnits: 100,
      seedUnit: 'seeds/ac',
    });
    expect(refused.code).toBe('INSUFFICIENT_INVENTORY');
    const data = refused.data as Record<string, unknown>;
    expect(data['productId']).toBe('seed-corn');
    expect(data['requiredQuantity']).toBe(100);
    expect(data['enablingTool']).toBe(REFUGE_ENABLING_TOOL);
  });

  test('a matching lot is consumed once and cannot be consumed twice', () => {
    const request = {
      workOrderId: 'WO-W4',
      cropId: 'corn',
      seedUnits: 50,
      seedUnit: 'seeds/ac',
    };
    const first = consumeSeedInventoryForPlantOrder(
      stateWithSeedLot(),
      request,
    );
    expect(first.code).toBe('OK');
    const after = first.state.inventory.find((lot) => lot.id === 'L-W4-SEED');
    expect(after?.quantity).toBe(150);
    const second = consumeSeedInventoryForPlantOrder(first.state, request);
    expect(second.code).toBe('ALREADY_CONSUMED');
    expect(
      second.state.inventory.find((lot) => lot.id === 'L-W4-SEED')?.quantity,
    ).toBe(150);
  });
});

describe('w4 refuge programmes fail closed', () => {
  test('a refuge requirement with no persisted acres is refused', () => {
    const gated = refugeOrderGate(
      stateWithRefugeContract(['refuge_record']),
      'seed-corn',
    );
    expect(gated.code).toBe('REFUGE_REQUIRED');
    const data = gated.data as Record<string, unknown>;
    expect(data['requiredRefugePct']).toBe(REQUIRED_REFUGE_PCT);
    expect(data['enablingTool']).toBe(REFUGE_ENABLING_TOOL);
  });

  test('persisted refuge acres must meet the published share', () => {
    const state = stateWithRefugeContract(['refuge_record']);
    const attested = refugeOrderGate(state, 'seed-corn', {
      refugeAcres: 10,
      refugeTotalAcres: 100,
    });
    expect(attested.code).toBe('REFUGE_SHORTFALL');
    expect((attested.data as Record<string, unknown>)['refugeSource']).toBe(
      'attested',
    );
    const short = stateWithRefugeContract(['refuge_record'], {
      refugeAcres: 10,
      refugeTotalAcres: 100,
    });
    expect(refugeOrderGate(short, 'seed-corn').code).toBe('REFUGE_SHORTFALL');
    const compliant = stateWithRefugeContract(['refuge_record'], {
      refugeAcres: 25,
      refugeTotalAcres: 100,
    });
    expect(refugeOrderGate(compliant, 'seed-corn').code).toBe('OK');
    const persisted = stateWithRefugeContract(['refuge_record'], {
      refugeAcres: 30,
      refugeTotalAcres: 100,
    });
    expect(refugeOrderGate(persisted, 'seed-corn').code).toBe('OK');
  });

  test('a later short attestation is refused even after compliant refuge is persisted', () => {
    const compliant = stateWithRefugeContract(['refuge_record'], {
      refugeAcres: 25,
      refugeTotalAcres: 100,
    });
    const later = refugeOrderGate(compliant, 'seed-corn', {
      refugeAcres: 5,
      refugeTotalAcres: 100,
    });
    expect(later.code).toBe('REFUGE_SHORTFALL');
    expect((later.data as Record<string, unknown>)['refugeSource']).toBe(
      'attested',
    );
  });

  test('refuge evidence from another programme cannot satisfy this one', () => {
    const state = stateWithRefugeContract(['refuge_record']);
    const otherProgramme: FarmState = {
      ...state,
      inventory: state.inventory.map((lot) =>
        lot.id === 'L-W4-SEED'
          ? {
              ...lot,
              specialtyIdentity: {
                programmeId: 'high_oleic_soybean',
                refugeAcres: 50,
                refugeTotalAcres: 100,
              },
            }
          : lot,
      ),
    };
    expect(refugeOrderGate(otherProgramme, 'seed-corn').code).toBe(
      'REFUGE_REQUIRED',
    );
  });

  test('input ordering and the market read publish the refuge requirement', () => {
    const state = stateWithRefugeContract(['refuge_record']);
    const ordered = invoke('order_input', state, {
      product: 'seed-corn',
      quantity: 10,
    });
    expect(ordered.code).toBe('REFUGE_REQUIRED');
    const orderedData = ordered.data as Record<string, unknown>;
    expect(orderedData['enablingTool']).toBe(REFUGE_ENABLING_TOOL);
    const read = invoke('get_input_market', state);
    const data = read.data as Record<string, unknown>;
    const terms = data['refugeTerms'] as Record<string, unknown>;
    expect(terms['requiredRefugePct']).toBe(REQUIRED_REFUGE_PCT);
    expect(terms['enablingTool']).toBe('order_input');
  });

  test('order_input evaluates the current attestation end-to-end', () => {
    const first = stateWithRefugeContract(['refuge_record']);
    const accepted = invoke('order_input', first, {
      product: 'seed-corn',
      quantity: 10,
      refugeAcres: 20,
      refugeTotalAcres: 100,
    });
    expect(['OK', 'PARTIAL_FILL']).toContain(accepted.code);
    const rejected = invoke('order_input', accepted.state, {
      product: 'seed-corn',
      quantity: 10,
      refugeAcres: 5,
      refugeTotalAcres: 100,
    });
    expect(rejected.code).toBe('REFUGE_SHORTFALL');
  });

  test('a neutral rationing cap is not a named shock', () => {
    expect(
      supplyShockRationingPct(
        [
          {
            id: 'S',
            shockId: 'neutral',
            category: 'fertilizer',
            status: 'active',
            startedYearIndex: 0,
            startedDay: 1,
            expiresYearIndex: 1,
            expiresDay: 1,
            severity: 0,
            rationingPct: 100,
          },
        ],
        'fertilizer',
      ),
    ).toBe(100);
    expect(
      activeRationingShock(undefined, { yearIndex: 0, day: 1 }, 'fertilizer'),
    ).toBeUndefined();
  });
});

describe('w4 observation surfaces in-transit input cash', () => {
  test('scheduled prepaid deliveries appear as in-transit cents', () => {
    const state = buildStartingState(catalog);
    const funded: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: 'PO-W4',
          kind: 'input_delivery',
          dueDay: state.clock.day + 1,
          dueYearIndex: state.clock.yearIndex,
          amountCents: 12_345,
          productId: 'seed-corn',
          quantity: 10,
          unit: 'seeds',
          inventoryLotId: 'L-PO-W4',
        },
      ],
    };
    expect(inputOrdersInTransitCents(funded)).toBe(12_345);
    const observation = inputMarketObservation(funded);
    expect(observation.inputOrdersInTransitCents).toBe(12_345);
    expect(observation.scheduledInputOrders).toBe(1);
    const read = invoke('get_input_market', funded);
    expect(
      (read.data as Record<string, unknown>)['inputOrdersInTransitCents'],
    ).toBe(12_345);
  });

  test('an active plant order short of seed raises an enabling alert', () => {
    const state = buildStartingState(catalog);
    const withOrder: FarmState = {
      ...state,
      workOrders: [
        ...state.workOrders,
        {
          id: 'WO-W4',
          operation: 'plant',
          status: 'active',
          effectData: {
            kind: 'plant_crop',
            cropId: 'corn',
            seedUnits: 100,
            seedUnit: 'seeds/ac',
            populationFactor: 1,
          },
        } as FarmState['workOrders'][number],
      ],
    };
    const observation = inputMarketObservation(withOrder);
    expect(observation.seedShortageAlerts).toHaveLength(1);
    const alert = observation.seedShortageAlerts[0];
    expect(alert?.enablingTool).toBe('order_input');
    expect(alert?.productId).toBe('seed-corn');
  });
});

describe('w4 custom-work demand is neighbour-authored', () => {
  test('published offers carry neighbour terms and settle only when accepted', () => {
    const state = buildStartingState(catalog);
    const offers = publishedCustomJobOffers(state);
    expect(offers.length).toBeGreaterThan(0);
    expect(
      offers.every((candidate) => candidate.clientId.startsWith('neighbour:')),
    ).toBe(true);
    expect(
      offers.every(
        (candidate) => candidate.rateCents > 0 && candidate.units > 0,
      ),
    ).toBe(true);
    const offer = offers.find(
      (candidate) => candidate.service === 'custom_tillage',
    );
    if (offer === undefined) throw new Error('no published tillage offer');
    const quote = invoke('quote_custom_job', state, {
      offerId: offer.offerId,
    });
    expect(quote.code).toBe('OK');
    const before = state.finance.cashCents;
    const accepted = acceptCustomJob(state, offer.offerId);
    expect(accepted.code).toBe('OK');
    // The neighbour rate is not re-priced against a scarce-week contractor
    // quote, so assert the settled ledger shape rather than a profit.
    const acceptedData = accepted.data as {
      netCents: number;
      crewCostCents?: number;
    };
    expect(accepted.state.finance.cashCents).toBe(
      before + acceptedData.netCents - (acceptedData.crewCostCents ?? 0),
    );
    expect(
      accepted.state.extendedSystems?.customJobMarket?.acceptedOfferIds,
    ).toContain(offer.offerId);
    const repeated = acceptCustomJob(accepted.state, offer.offerId);
    expect(repeated.code).toBe('ALREADY_ACCEPTED');
    expect(repeated.state.finance.cashCents).toBe(
      accepted.state.finance.cashCents,
    );
  });

  test('owner hours are computed unconditionally before settlement', () => {
    const state = buildStartingState(catalog);
    const key = 'custom_offer:bulk:400:40:0';
    const enforced: FarmState = {
      ...state,
      programsState: {
        applications: [...(state.programsState?.applications ?? []), key],
        funds: state.programsState?.funds ?? {},
      },
    };
    const offer = publishedCustomJobOffers(enforced).find(
      (candidate) => candidate.offerId === 'bulk',
    );
    if (offer === undefined) throw new Error('posted offer not published');
    expect(customJobOwnerHours(offer)).toBeGreaterThan(
      CUSTOM_JOB_OWNER_HOURS_AVAILABLE,
    );
    const refused = invoke('accept_custom_job', enforced, {
      offerId: 'bulk',
    });
    expect(refused.code).toBe('CAPACITY_EXCEEDED');
    expect(
      (refused.data as Record<string, unknown>)['ownerHoursAvailable'],
    ).toBe(CUSTOM_JOB_OWNER_HOURS_AVAILABLE);
  });
});

describe('w4 sale routing is unit-aware and lot-specific', () => {
  test('weight-unit crops are not redirected to the bushel elevator', () => {
    const state = buildStartingState(catalog);
    const withLot: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-W4-POTATO',
          productId: 'potato',
          quantity: 10,
          unit: 'cwt',
          valueCents: 5_000,
        },
      ],
    };
    const redirect = cropSaleRedirectFor(withLot, 'potato');
    expect(redirect.redirect).toContain('sell_direct');
    expect(redirect.redirect).not.toContain('settle_elevator');
    expect(redirect.unit).toBe('cwt');
    const result = invoke('sell_product', withLot, { product: 'potato' });
    expect(result.code).toBe('VALIDATION_ERROR');
    const data = result.data as Record<string, unknown>;
    expect(data['redirect']).not.toContain('settle_elevator');
    const named = invoke('sell_product', withLot, {
      product: 'potato',
      lotId: 'L-W4-POTATO',
    });
    expect((named.data as Record<string, unknown>)['lotId']).toBe(
      'L-W4-POTATO',
    );
  });

  test('sell_direct selects the named lot', () => {
    const state = buildStartingState(catalog);
    const withLots: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-W4-A',
          productId: 'potato',
          quantity: 5,
          unit: 'cwt',
          valueCents: 1_000,
        },
        {
          id: 'L-W4-B',
          productId: 'potato',
          quantity: 8,
          unit: 'cwt',
          valueCents: 2_000,
        },
      ],
    };
    const sold = invoke('sell_direct', withLots, {
      channel: 'direct_local',
      crop: 'potato',
      quantity: 5,
      lotId: 'L-W4-B',
    });
    expect(sold.code).toBe('OK');
    expect((sold.data as Record<string, unknown>)['lotId']).toBe('L-W4-B');
    const missing = invoke('sell_direct', withLots, {
      channel: 'direct_local',
      crop: 'potato',
      quantity: 1,
      lotId: 'L-W4-MISSING',
    });
    expect(missing.code).toBe('NO_SUCH_LOT');
  });
});

describe('w4 limit orders do not pretend to fill', () => {
  test('place_limit_order parks a resting order without moving cash', async () => {
    const run = await createRun({ seed: 'w4-limit-order' });
    const session = createSession(run);
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'place_limit_order', {
      productId: 'corn',
      quantity: 100,
      priceCents: 500,
      expiresDay: 10,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['status']).toBe('resting');
    expect(data['fillSimulated']).toBe(false);
    expect(data['cashEffectCents']).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(before);
  });
});
