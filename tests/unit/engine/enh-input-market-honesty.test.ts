/** Input-market honesty: one quote authority, real provenance, advisory pH, persisted dates. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  adviceObservation,
  PUBLISHED_ADVICE_SOURCES,
} from '../../../src/farmbench/engine/info-network.ts';
import {
  inputDeliveryEtaTick,
  macroAdjustedUnitPriceCents,
  SUPPLIER_PRICE_SHOCK_PCT,
  SUPPLIER_PRICE_SHOCK_PROBABILITY,
  SUPPLIER_STRIKE_PROBABILITY,
  supplierQuotedUnitPriceCents,
} from '../../../src/farmbench/engine/input-market.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  amendmentUptakeFactor,
  amendmentWaterFactor,
  applySoilAmendment,
} from '../../../src/farmbench/engine/soil-amendments.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

/** One quote row from the input-market board. */
interface QuoteRow {
  readonly productId: string;
  readonly basePriceCents: number;
  readonly basePriceProvenance: {
    readonly source: string;
    readonly confidence: string;
  };
  readonly unitPriceCents: number;
  readonly supplierStandingPriceMultiplier: number;
  readonly priceShockApplied: boolean;
  readonly strikeExpected: boolean;
  readonly priceMultiplier: number;
  readonly priceIndexId: string | null;
  readonly commodityMovePct: number;
  readonly betaCommodity: number | null;
  readonly betaEnergy: number | null;
  readonly energyMovePct: number | null;
}

function board(state: FarmState, seed?: string) {
  const tool = findTool('get_input_market');
  if (tool === undefined) throw new Error('missing get_input_market');
  const result = tool.invoke(
    state,
    {},
    seed === undefined ? { catalog } : { catalog, seed },
  );
  if (result.code !== 'OK') throw new Error(`board returned ${result.code}`);
  return result.data as {
    readonly products: readonly QuoteRow[];
    readonly ignoredArgs?: readonly string[];
  };
}

function quoteOf(state: FarmState, productId: string, seed?: string) {
  const row = board(state, seed).products.find(
    (quote) => quote.productId === productId,
  );
  if (row === undefined) throw new Error(`no quote for ${productId}`);
  return row;
}

/** Product/supplier pair with seeded price-shock exposure. */
function shockFixture() {
  const supplier = catalog.products.supplier_policies.find(
    (candidate) =>
      candidate.price_shock_events === true &&
      catalog.products.products.some(
        (offered) =>
          offered.supplier_id === candidate.id && offered.category !== 'seed',
      ),
  );
  if (supplier === undefined) throw new Error('no price-shock supplier');
  const product = catalog.products.products.find(
    (candidate) =>
      candidate.supplier_id === supplier.id && candidate.category !== 'seed',
  );
  if (product === undefined) throw new Error('no supplier product');
  return { supplier, product };
}

/** Seed whose shock draws fire without the supplier striking. */
function shockSeed(state: FarmState, supplierId: string): string {
  for (let index = 0; index < 512; index += 1) {
    const candidate = `input-honesty-${index}`;
    const strike = uniform(
      candidate,
      'markets',
      state.clock.day,
      `supplier_strike:${state.clock.yearIndex}:${supplierId}:1`,
      0,
    );
    const shock = uniform(
      candidate,
      'markets',
      state.clock.day,
      `supplier_price_shock:${state.clock.yearIndex}:${supplierId}:1`,
      0,
    );
    if (
      strike >= SUPPLIER_STRIKE_PROBABILITY &&
      shock < SUPPLIER_PRICE_SHOCK_PROBABILITY
    ) {
      return candidate;
    }
  }
  throw new Error('no deterministic shock seed');
}

// @lat: [[marketing-channels#Input market quote derivation#Product quote]]
describe('input market quote honesty', () => {
  test('the displayed quote is exactly supplierQuotedUnitPriceCents', async () => {
    const run = await createRun({ seed: 'input-honesty-authority' });
    const { supplier, product } = shockFixture();
    const seed = shockSeed(run.state, supplier.id);
    const quote = quoteOf(run.state, product.id, seed);
    expect(quote.strikeExpected).toBe(false);
    expect(quote.priceShockApplied).toBe(true);
    // Rebuild the engine's own chain from the published readout, then compare
    // the display with the single quoting authority: no parallel arithmetic.
    const shockQuotedCents = Math.round(
      quote.basePriceCents * quote.priceMultiplier,
    );
    const macroCents = macroAdjustedUnitPriceCents(
      shockQuotedCents,
      quote.priceIndexId,
      quote.commodityMovePct,
      quote.energyMovePct ?? 0,
    );
    const authorityCents = Math.max(
      1,
      Math.round(
        supplierQuotedUnitPriceCents(
          macroCents,
          100,
          quote.priceShockApplied,
          SUPPLIER_PRICE_SHOCK_PCT,
        ) * quote.supplierStandingPriceMultiplier,
      ),
    );
    expect(quote.unitPriceCents).toBe(authorityCents);
    // The order path settles the same number the board displays.
    const funded: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 10_000_000 },
    };
    const ordered = await invokeTool(
      createSession({ ...run, state: funded, seed }),
      'order_input',
      { product: product.id, quantity: 1 },
    );
    expect(ordered.code).toBe('OK');
    expect((ordered.data as { unitPriceCents: number }).unitPriceCents).toBe(
      quote.unitPriceCents,
    );
  });

  test('the catalog is the published source of the base price', async () => {
    const run = await createRun({ seed: 'input-honesty-provenance' });
    const { product } = shockFixture();
    const quote = quoteOf(run.state, product.id);
    expect(quote.basePriceCents).toBe(product.base_price.amount_cents);
    expect(quote.basePriceProvenance).toEqual(product.provenance);
    expect(['low', 'medium', 'high']).toContain(
      quote.basePriceProvenance.confidence,
    );
  });

  test('the commodity leg reads the live corn close, not a caller number', async () => {
    const run = await createRun({ seed: 'input-honesty-macro' });
    const profileBase =
      run.state.market?.priceProfiles?.['corn']?.basePriceCents ?? 500;
    const rallied: FarmState = {
      ...run.state,
      market: {
        ...(run.state.market ?? { pricesCents: {} }),
        pricesCents: {
          ...(run.state.market?.pricesCents ?? {}),
          corn: Math.round(profileBase * 1.2),
        },
      },
    };
    const quote = quoteOf(rallied, 'fertilizer-n');
    expect(quote.priceIndexId).toBe('fertilizer');
    expect(quote.commodityMovePct).toBe(20);
    expect(quote.betaCommodity).toBe(0.35);
  });
});

// @lat: [[machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
describe('lime booking is advisory above sufficiency', () => {
  const SPREADER_ID = 'M-HONESTY-SPREADER';

  function limeState(): FarmState {
    // The opening field sits at pH 6.5: inside the sufficiency band, below
    // the engine's 7.0 ceiling.
    const base = buildStartingState(catalog);
    return {
      ...base,
      finance: { ...base.finance, cashCents: 50_000_000 },
      inventory: [
        ...base.inventory,
        {
          id: 'L-HONESTY-LIME',
          productId: 'lime',
          quantity: 100,
          unit: 't',
          valueCents: 100_000,
        },
      ],
      machinery: {
        ...base.machinery,
        machines: [
          ...base.machinery.machines,
          {
            machineId: SPREADER_ID,
            equipmentId: 'lime_capable_spreader',
            condition: 100,
            engineHours: 0,
            lastServiceEngineHours: 0,
            fullConditionValueCents: 2_400_000,
            resaleValueCents: 2_400_000,
            winterDiesel: true,
            configure: { installedOptions: ['lime_spreader_kit'] },
          } as never,
        ],
      },
    };
  }

  function invokeLime(state: FarmState) {
    const tool = findTool('apply_lime');
    if (tool === undefined) throw new Error('missing apply_lime');
    return tool.invoke(
      state,
      {
        field_id: state.fields[0]?.id,
        // One 400 kg hopper load over the opening 40 acre field.
        tonsPerAcre: 0.01,
        incorporationPlanned: true,
        spreaderId: SPREADER_ID,
      },
      { catalog },
    );
  }

  test('a sufficient field is refused at the agronomic window', () => {
    const state = limeState();
    expect(state.fields[0]?.soil.ph).toBe(6.5);
    const refused = invokeLime(state);
    expect(refused.code).toBe('LIME_AGRONOMIC_WINDOW_CLOSED');
    expect((refused.data as { enablingTool?: string }).enablingTool).toBe(
      'get_soil_status',
    );
  });

  test('stale lime on an acidic field warns and names the retest', () => {
    const run = limeState();
    const field = run.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stale: FarmState = {
      ...run,
      clock: clockAtTick((365 + 200 - 1) * 4),
      fields: [
        {
          ...field,
          soil: { ...field.soil, ph: 5.6 },
          lime: {
            status: 'incorporated',
            appliedYearIndex: 0,
            appliedDay: 1,
          },
        },
        ...run.fields.slice(1),
      ],
    };
    const booked = invokeLime(stale);
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const warnings = (booked.data as { warnings?: readonly string[] }).warnings;
    expect(warnings?.some((row) => row.includes('stale'))).toBe(true);
    expect(
      (booked.data as { agronomicEnablingTools?: readonly string[] })
        .agronomicEnablingTools,
    ).toContain('soil_test');
  });

  test('the pH ceiling remains a real engine block', () => {
    const run = limeState();
    const field = run.fields[0];
    if (field === undefined) throw new Error('missing field');
    const saturated: FarmState = {
      ...run,
      fields: [
        { ...field, soil: { ...field.soil, ph: 7.2 } },
        ...run.fields.slice(1),
      ],
    };
    const refused = invokeLime(saturated);
    expect(refused.code).toBe('LIME_AGRONOMIC_WINDOW_CLOSED');
    expect(refused.state).toBe(saturated);
  });
});

// @lat: [[machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
describe('durations crossing the year boundary persist their end date', () => {
  test('a forward input order keeps its persisted due year and day', async () => {
    const run = await createRun({ seed: 'input-honesty-year' });
    const clock = clockAtTick((365 - 1) * 4 + 2);
    const state: FarmState = {
      ...run.state,
      clock,
      finance: { ...run.state.finance, cashCents: 10_000_000 },
    };
    const session = createSession({ ...run, state });
    const ordered = await invokeTool(session, 'order_input', {
      product: 'fertilizer-n',
      quantity: 1,
    });
    expect(['OK', 'PARTIAL_FILL']).toContain(ordered.code);
    const data = ordered.data as {
      dueDay: number;
      dueYearIndex: number;
      etaTick: number;
    };
    // Next-morning delivery from the last day of the year wraps exactly once.
    expect(data.dueDay).toBe(1);
    expect(data.dueYearIndex).toBe(1);
    expect(data.etaTick).toBe(inputDeliveryEtaTick(1, 1));
    const scheduled = session.run.state.scheduled.find(
      (item) => item.kind === 'input_delivery',
    );
    expect(scheduled?.dueDay).toBe(1);
    expect(scheduled?.dueYearIndex).toBe(1);
  });

  test('a forward delivery day earlier than today rolls into next year', async () => {
    const run = await createRun({ seed: 'input-honesty-forward' });
    const state: FarmState = {
      ...run.state,
      clock: clockAtTick((364 - 1) * 4 + 2),
      finance: { ...run.state.finance, cashCents: 10_000_000 },
    };
    const ordered = await invokeTool(
      createSession({ ...run, state }),
      'order_input',
      { product: 'fertilizer-n', quantity: 1, deliveryDay: 5 },
    );
    expect(['OK', 'PARTIAL_FILL']).toContain(ordered.code);
    const data = ordered.data as { dueDay: number; dueYearIndex: number };
    expect(data.dueDay).toBe(5);
    expect(data.dueYearIndex).toBe(1);
  });

  test('amendment records expose the persisted end across the boundary', async () => {
    const run = await createRun({ seed: 'input-honesty-amendments' });
    const clock = clockAtTick((300 - 1) * 4 + 1);
    const state: FarmState = { ...run.state, clock };
    const statusTool = findTool('get_amendment_status');
    if (statusTool === undefined) throw new Error('missing status tool');
    for (const [id, duration, untilDay, untilYear] of [
      ['compost', 365, 665, 1],
      ['biochar', 730, 730, 2],
    ] as const) {
      const applied = applySoilAmendment(state, 'F-001', id, clock);
      if (!applied.ok) throw new Error(`failed to apply ${id}`);
      const field = applied.state.fields[0];
      if (field === undefined) throw new Error('missing field');
      const nextYear = clockAtTick(365 * 4 + 3);
      expect(amendmentUptakeFactor(field, nextYear)).toBeGreaterThan(1);
      expect(amendmentWaterFactor(field, nextYear)).toBeGreaterThan(1);
      const status = statusTool.invoke(
        applied.state,
        { fieldId: 'F-001' },
        { catalog },
      );
      const record = (
        status.data as {
          records: readonly {
            durationDays?: number;
            untilDay: number;
            untilYearIndex?: number;
          }[];
        }
      ).records[0];
      expect(record?.durationDays).toBe(duration);
      expect(record?.untilDay).toBe(untilDay);
      expect(record?.untilYearIndex).toBe(untilYear);
    }
  });
});

// @lat: [[marketing-channels#Marketing channels#Unit-aware crop sale routing]]
describe('accepted arguments that change nothing are echoed', () => {
  test('manage_sprayer echoes unmodelled cleanout/storage arguments', async () => {
    const run = await createRun({ seed: 'input-honesty-sprayer' });
    const result = await invokeTool(createSession(run), 'manage_sprayer', {
      action: 'status',
      chemical: 'glyphosate',
      extraStorageKg: 5,
      hailRiskMultiplier: 2,
      moldRisk: 0.5,
      storageBookedLb: 10,
    });
    expect(result.code).toBe('OK');
    expect(
      (result.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toEqual([
      'chemical',
      'extraStorageKg',
      'hailRiskMultiplier',
      'moldRisk',
      'storageBookedLb',
    ]);
  });

  test('amendment tools reject unmodelled soil, weather and paging arguments', async () => {
    const run = await createRun({ seed: 'input-honesty-amendment-args' });
    const session = createSession(run);
    const applied = await invokeTool(session, 'apply_soil_amendment', {
      fieldId: 'F-001',
      amendmentId: 'compost',
      soilMoistureMm: 10,
      soilTempC: 20,
      weatherRecord: 'caller-record',
    });
    expect(applied.code).toBe('VALIDATION_ERROR');
    const status = await invokeTool(session, 'get_amendment_status', {
      fieldId: 'F-001',
      fromDay: 1,
      limit: 2,
      zoneId: 'z-1',
    });
    expect(status.code).toBe('VALIDATION_ERROR');
    // The closed schemas still admit the declared read keys.
    const accepted = await invokeTool(session, 'get_amendment_status', {
      fieldId: 'F-001',
    });
    expect(accepted.code).toBe('OK');
  });

  test('the input-market board echoes read filters it does not apply', async () => {
    const run = await createRun({ seed: 'input-honesty-board-args' });
    const tool = findTool('get_input_market');
    if (tool === undefined) throw new Error('missing get_input_market');
    const result = tool.invoke(
      run.state,
      { supplierId: 'fuel_terminal', inputProductId: 'lime', limit: 2 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(
      (result.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toEqual(['supplier_id', 'inputProductId', 'limit']);
  });
});

// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
describe('advice accuracy and bias are engine-published', () => {
  test('one read is deterministic and carries the source table values', () => {
    const source = PUBLISHED_ADVICE_SOURCES.find(
      (entry) => entry.id === 'extension_bulletin',
    );
    if (source === undefined) throw new Error('missing advice source');
    const first = adviceObservation(source.id, 120, 0.4);
    const second = adviceObservation(source.id, 120, 0.4);
    expect(second).toEqual(first);
    expect(first.accuracy).toBe(source.accuracy);
    expect(first.bias).toBe(source.bias);
    expect(first.conflictOfInterest).toBe(source.sellsRecommendation);
    // A different noise draw moves the value but never the published terms.
    const noisier = adviceObservation(source.id, 120, -0.4);
    expect(noisier.value).not.toBe(first.value);
    expect(noisier.accuracy).toBe(source.accuracy);
    expect(noisier.bias).toBe(source.bias);
  });
});
