/** Sales-readiness v2: macro-coupling quote, observation and boundary wiring. */
import { describe, expect, test } from 'bun:test';
import { PROVISIONAL_REGISTER } from '../../../src/farmbench/catalog/provisional.ts';
import { SOURCE_REGISTER } from '../../../src/farmbench/catalog/source-register.ts';
import { FSA_CALIBRATED_REFERENCE_CENTS } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { MACRO_COUPLING_BETAS } from '../../../src/farmbench/engine/input-market.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { CALIBRATION_BANDS } from '../../../src/farmbench/validity/calibration.ts';

interface QuoteRow {
  readonly productId: string;
  readonly commodityMovePct: number;
  readonly commodityReference?: {
    readonly crop: string;
    readonly priceCents: number;
    readonly basePriceCents: number;
    readonly movePct: number;
    readonly basePriceProvenance?: {
      readonly sourceId: string;
      readonly confidence: string;
    } | null;
  };
  readonly available: number;
  readonly discountCents: number;
}

interface MarketData {
  readonly commodityReference?: {
    readonly crop: string;
    readonly priceCents: number;
    readonly basePriceCents: number;
    readonly movePct: number;
    readonly basePriceProvenance?: {
      readonly sourceId: string;
      readonly confidence: string;
    } | null;
  };
  readonly products: readonly QuoteRow[];
}

function findQuote(data: MarketData, productId: string): QuoteRow {
  const quote = data.products.find((row) => row.productId === productId);
  if (quote === undefined) throw new Error(`missing quote ${productId}`);
  return quote;
}

describe('macro coupling readout', () => {
  test('input market publishes the corn reference and its baseline provenance', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_input_market', {});
    expect(result.code).toBe('OK');
    const data = result.data as MarketData;
    const reference = data.commodityReference;
    expect(reference?.crop).toBe('corn');
    expect(reference?.priceCents).toBe(run.state.market?.pricesCents['corn']);
    expect(reference?.basePriceCents).toBe(
      run.state.market?.priceProfiles?.['corn']?.basePriceCents,
    );
    // The coupling baseline is the catalog profile base, not the FSA table.
    expect(reference?.basePriceCents).not.toBe(
      FSA_CALIBRATED_REFERENCE_CENTS.corn,
    );
    expect(reference?.basePriceProvenance?.sourceId).toBe(
      'crop-base-price-corn',
    );
    expect(reference?.basePriceProvenance?.confidence).toBe('low');
    const fertilizer = findQuote(data, 'fertilizer-n');
    expect(fertilizer.commodityReference).toEqual(reference);
    expect(fertilizer.commodityMovePct).toBe(reference?.movePct);
  });

  test('buyer terms publish on a fresh run with no counterparty rows', async () => {
    const run = await createRun({ seed: '1' });
    const bare = {
      ...run.state,
      reputation: {
        ...(run.state.reputation as Record<string, unknown>),
        counterparties: {},
      },
    } as typeof run.state;
    const observation = buildObservation(bare);
    expect(observation.sales?.buyerTerms).toBeDefined();
    expect(observation.sales?.buyerTerms?.enablingTool).toBe(
      'get_market_standing',
    );
  });

  test('quantity preview prices the bulk tier the order will reach', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const all = await invokeTool(session, 'get_input_market', {});
    const preview = await invokeTool(session, 'get_input_market', {
      quantity: 10,
    });
    expect(all.code).toBe('OK');
    expect(preview.code).toBe('OK');
    const full = findQuote(all.data as MarketData, 'fertilizer-n');
    const small = findQuote(preview.data as MarketData, 'fertilizer-n');
    expect(small.available).toBe(10);
    expect(small.discountCents).toBeGreaterThan(0);
    expect(small.discountCents).toBeLessThan(full.discountCents);
  });

  test('saleable slice surfaces a fresh corn lot ahead of inert inventory', async () => {
    const run = await createRun({ seed: '1' });
    const freshCorn = {
      id: 'Z-MACRO-CORN',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      valueCents: 460_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    } as FarmState['inventory'][number];
    const state: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, freshCorn],
    };
    const observation = buildObservation(state);
    const lots = observation.sales?.saleableLots ?? [];
    expect(lots.some((lot) => lot.lotId === 'Z-MACRO-CORN')).toBe(true);
    expect(observation.sales?.saleableLotsDropped ?? 0).toBeGreaterThan(0);
    expect(observation.sales?.inventoryLookupTool).toBe('get_inventory');
  });

  test('rejected unknown macro arguments name the offending key', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_input_market', {
      commodityMovePct: -95,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    const data = result.data as {
      readonly unsupportedArgs?: readonly string[];
      readonly issues?: readonly {
        readonly path: string;
        readonly message: string;
      }[];
    };
    expect(data.unsupportedArgs).toEqual(['commodityMovePct']);
    expect(
      data.issues?.some(
        (issue) =>
          issue.path === '/commodityMovePct' &&
          issue.message === 'must NOT have additional properties',
      ),
    ).toBe(true);
  });

  test('macro betas are registered with a source row and calibration band', () => {
    const provisional = PROVISIONAL_REGISTER.find(
      (row) => row.constantId === 'macro-coupling-betas',
    );
    expect(provisional?.owner).toBe('markets');
    expect(
      SOURCE_REGISTER.some((row) => row.constantId === 'macro-coupling-betas'),
    ).toBe(true);
    const band = CALIBRATION_BANDS.find(
      (candidate) => candidate.id === 'macro-coupling-betas',
    );
    expect(band?.sourceId).toBe('macro-coupling-betas');
    for (const beta of Object.values(MACRO_COUPLING_BETAS)) {
      expect(Number.isFinite(beta.commodity)).toBe(true);
      expect(beta.energy).toBe(0);
    }
  });
});
