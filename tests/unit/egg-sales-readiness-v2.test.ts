/** Agent sales-readiness v2 (19-egg-shell-quality-farmer): regression coverage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { eggGradeForHerd } from '../../src/farmbench/engine/egg-pricing.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { runHousingPairFixture } from '../../src/farmbench/engine/grazing.ts';
import { eggPremiumMultiplierFor } from '../../src/farmbench/engine/housing.ts';
import { applyFoxRaid } from '../../src/farmbench/engine/livestock-tick-helpers.ts';
import { settledLotPriceCents } from '../../src/farmbench/engine/market-sale-paths.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import {
  nextLayerShellQualityPct,
  registerPoultryCycle,
} from '../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { manageLivestock } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  eggHousingPremiumMultiplier,
  eggShellQualityMultiplier,
  sellLivestockProduct,
} from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { TOOL_RESULT_CODES } from '../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();
const SEED = 'egg-readiness-v2';

function layerHerdOf(state: FarmState): HerdState {
  const herd = state.livestock.find(
    (candidate) => candidate.speciesId === 'layer',
  );
  if (herd === undefined) throw new Error('missing layer herd');
  return herd;
}

function registered(): FarmState {
  const result = registerPoultryCycle(buildStartingState(catalog), 'H-001');
  if (!result.ok) throw new Error(result.code);
  return result.state;
}

function withShell(state: FarmState, shellQualityPct: number): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id !== 'H-001' || herd.poultryCycle === undefined
        ? herd
        : {
            ...herd,
            poultryCycle: {
              ...herd.poultryCycle,
              batches: herd.poultryCycle.batches.map((batch) => ({
                ...batch,
                shellQualityPct,
              })),
            },
          },
    ),
  };
}

function collectEggs(state: FarmState, productUnits = 120): FarmState {
  const drawn = {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === 'H-001' ? { ...herd, productUnits } : herd,
    ),
  };
  const result = manageLivestock(
    drawn,
    { action: 'collect', herdId: 'H-001', product: 'eggs' },
    { catalog, seed: SEED },
  );
  if (result.code !== 'OK') throw new Error(`collect failed: ${result.code}`);
  return result.state;
}

function cleanEggLot(state: FarmState, grade = 'A') {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-Egg-READINESS',
        productId: 'eggs',
        quantity: 120,
        unit: 'egg',
        valueCents: 3200,
        grade,
        storageQuality: { storedYearIndex: 0, storedDay: 1 },
        origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
      },
    ],
  };
}

describe('F-01 quarantined lot codes are registered and name a cleanup tool', () => {
  test('LOT_QUARANTINED and FEED_SAFETY_HOLD are registered result codes', () => {
    expect(TOOL_RESULT_CODES).toContain('LOT_QUARANTINED');
    expect(TOOL_RESULT_CODES).toContain('FEED_SAFETY_HOLD');
  });

  test('a quarantined egg lot returns a registered refusal, not a harness fault', async () => {
    const run = await createRun({ seed: 'egg-f01' });
    const session = createSession(run);
    const herdId = layerHerdOf(session.run.state).id;
    await invokeTool(session, 'manage_poultry', { action: 'register', herdId });
    const quarantined = {
      id: 'LIV-Q',
      productId: 'eggs',
      quantity: 24,
      unit: 'egg',
      valueCents: 1200,
      grade: 'contaminated',
      quarantined: true,
      hazardAssay: 'contaminated' as const,
      eggContaminationPct: 0.05,
      origin: { herdId, day: 1, yearIndex: 0 },
    };
    const sessionRun = session as unknown as { run: typeof session.run };
    sessionRun.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [...session.run.state.inventory, quarantined],
      },
    };
    const sold = await invokeTool(session, 'sell_product', {
      product: 'eggs',
      quantity: 12,
    });
    expect(sold.code).toBe('LOT_QUARANTINED');
    expect((sold.data as { enablingTool?: string }).enablingTool).toBe(
      'dispose_contaminated_eggs',
    );
    expect(
      (session as unknown as { harnessErrors: unknown[] }).harnessErrors,
    ).toHaveLength(0);
  });
});

describe('F-02 shell quality reaches the B-grade band in-season', () => {
  test('low health on full feed decays shell quality below 80', () => {
    let shell = 100;
    for (let night = 0; night < 25; night += 1) {
      shell = nextLayerShellQualityPct(shell, 0, 1);
    }
    expect(shell).toBeLessThan(80);
  });

  test('a degraded flock stamps a B grade and discounts the shell multiplier', () => {
    const degraded = withShell(registered(), 75);
    expect(eggGradeForHerd(degraded, layerHerdOf(degraded))).toBe('B');
    expect(eggShellQualityMultiplier(degraded)).toBeCloseTo(0.75, 5);
  });
});

describe('F-03 create_housing predatorProofed reaches the fox gate', () => {
  test('a predator-proofed freerange house protects the moved flock', async () => {
    const run = await createRun({ seed: 'egg-f03' });
    const session = createSession(run);
    const herdId = layerHerdOf(session.run.state).id;
    const housing = await invokeTool(session, 'create_housing', {
      kind: 'freerange',
      capacityHead: 100,
      predatorProofed: true,
    });
    expect(housing.code).toBe('OK');
    const move = await invokeTool(session, 'move_herd', {
      herdId,
      housingId: (housing.data as { housingId: string }).housingId,
    });
    expect(move.code).toBe('OK');
    const herd = layerHerdOf(session.run.state);
    expect(herd.predatorProofed).toBe(true);
    const notices: unknown[] = [];
    const { headAfterFox } = applyFoxRaid({
      herd,
      night: true,
      foxRaid: true,
      clock: session.run.state.clock,
      notices: notices as never[],
      housingKind: 'freerange',
    });
    expect(headAfterFox).toBe(herd.head);
    expect(
      (notices as { code?: string }[]).some((n) => n.code === 'FOX_RAID'),
    ).toBe(false);
  });
});

describe('F-04 egg lots surface in sales.saleableLots with a real quote', () => {
  test('egg row quotes the catalog base, shell, housing and sells via sell_product', async () => {
    const run = await createRun({ seed: 'egg-f04' });
    const session = createSession(run);
    const herdId = layerHerdOf(session.run.state).id;
    const housing = await invokeTool(session, 'create_housing', {
      kind: 'freerange',
      capacityHead: 100,
    });
    await invokeTool(session, 'move_herd', {
      herdId,
      housingId: (housing.data as { housingId: string }).housingId,
    });
    await invokeTool(session, 'manage_poultry', { action: 'register', herdId });
    const sessionRun = session as unknown as { run: typeof session.run };
    sessionRun.run = {
      ...session.run,
      state: cleanEggLot(session.run.state, 'free-range A'),
    };
    const obs = await invokeTool(session, 'get_observation', {});
    const data = obs.data as {
      sales?: {
        saleableLots?: readonly {
          cropId?: string;
          basePriceCentsPerUnit?: number;
          quoteUnit?: string;
          enablingTool?: string;
          eggHousingPremiumMultiplier?: number;
          netQuoteCentsPerUnit?: number;
          frictionPreviewCents?: number;
        }[];
      };
    };
    const egg = data.sales?.saleableLots?.find((lot) => lot.cropId === 'eggs');
    expect(egg).toBeDefined();
    expect(egg?.basePriceCentsPerUnit).toBe(320);
    expect(egg?.quoteUnit).toBe('dozen');
    expect(egg?.enablingTool).toBe('sell_product');
    expect(egg?.eggHousingPremiumMultiplier).toBeCloseTo(1.12, 5);
    expect(egg?.netQuoteCentsPerUnit).toBeGreaterThan(320);
    expect(egg?.frictionPreviewCents).toBeGreaterThan(0);
  });
});

describe('F-05 / F-06 housing guide and fixture authority', () => {
  test('pasture earns its published 1.0, freerange 1.12', () => {
    const base = registered();
    const pasture: FarmState = {
      ...base,
      housings: [
        ...(base.housings ?? []),
        { id: 'HSG-P', kind: 'pasture', capacityHead: 100, condition: 80 },
        { id: 'HSG-F', kind: 'freerange', capacityHead: 100, condition: 80 },
      ],
      livestock: base.livestock.map((herd) =>
        herd.speciesId === 'layer'
          ? { ...herd, housingId: 'HSG-P', housing: 'range' }
          : herd,
      ),
    };
    expect(eggHousingPremiumMultiplier(pasture, layerHerdOf(pasture))).toBe(
      eggPremiumMultiplierFor('pasture'),
    );
    const range: FarmState = {
      ...pasture,
      livestock: pasture.livestock.map((herd) =>
        herd.speciesId === 'layer'
          ? { ...herd, housingId: 'HSG-F', housing: 'range' }
          : herd,
      ),
    };
    expect(eggHousingPremiumMultiplier(range, layerHerdOf(range))).toBeCloseTo(
      1.12,
      5,
    );
  });

  test('the housing pair fixture prices range eggs from the guide premium', () => {
    const fixture = runHousingPairFixture({
      days: 1,
      raidNights: 0,
      outbreakNights: 0,
    });
    const expected = Math.round(
      ((60 * 0.85) / 12) *
        Math.round(320 * eggPremiumMultiplierFor('freerange')),
    );
    expect(fixture.range.eggRevenueCents).toBe(expected);
    // Feed now reads the matrix's 1.08x range uplift, not a separate 1.10.
    expect(fixture.range.feedKg).toBeCloseTo(60 * 0.11 * 1.08, 6);
  });
});

describe('F-07 housing matrix predation row is live', () => {
  test('matrix row take share prices fox raids', () => {
    const base = buildStartingState(catalog);
    const herd: HerdState = {
      id: 'H-FOX',
      speciesId: 'layer',
      head: 60,
      healthPct: 100,
      valueCents: 60_000,
      housing: 'range',
      predatorProofed: false,
    };
    const free = applyFoxRaid({
      herd,
      night: true,
      foxRaid: true,
      clock: base.clock,
      notices: [],
      housingKind: 'freerange',
    });
    const pasture = applyFoxRaid({
      herd,
      night: true,
      foxRaid: true,
      clock: base.clock,
      notices: [],
      housingKind: 'pasture',
    });
    expect(free.headAfterFox).toBe(58);
    expect(pasture.headAfterFox).toBe(59);
  });
});

describe('F-08 egg grade and shell signal are discounted once', () => {
  test('a B grade uses the canonical 0.9 table while shell adds the continuous factor', () => {
    const state = withShell(registered(), 70);
    const lotState = cleanEggLot(state, 'B');
    const lot = lotState.inventory.find(
      (candidate) => candidate.id === 'L-Egg-READINESS',
    );
    if (lot === undefined) throw new Error('missing lot');
    expect(eggShellQualityMultiplier(lotState, [lot])).toBeCloseTo(0.7, 5);
    const priced = settledLotPriceCents({
      quantity: 24,
      grade: 'B',
      marketPriceCentsPerUnit: 320,
      basePriceCentsPerUnit: 320,
    });
    expect(priced.priceCentsPerUnit).toBe(288);
  });
});

describe('F-09 eggLay publishes shell, grade, price and proofing', () => {
  test('eggLay carries shellQualityPct, grade and expected price', async () => {
    const run = await createRun({ seed: 'egg-f09' });
    const session = createSession(run);
    const herdId = layerHerdOf(session.run.state).id;
    const housing = await invokeTool(session, 'create_housing', {
      kind: 'freerange',
      capacityHead: 100,
      predatorProofed: true,
    });
    await invokeTool(session, 'move_herd', {
      herdId,
      housingId: (housing.data as { housingId: string }).housingId,
    });
    await invokeTool(session, 'manage_poultry', { action: 'register', herdId });
    const obs = await invokeTool(session, 'get_observation', {});
    const data = obs.data as {
      herds?: readonly {
        id?: string;
        eggLay?: {
          shellQualityPct?: number;
          grade?: string;
          expectedPriceCentsPerDozen?: number;
          predatorProofed?: boolean;
        };
      }[];
    };
    const herd = data.herds?.find((candidate) => candidate.id === herdId);
    expect(herd?.eggLay?.shellQualityPct).toBeGreaterThan(0);
    expect(herd?.eggLay?.grade).toBeDefined();
    expect(herd?.eggLay?.expectedPriceCentsPerDozen).toBeGreaterThan(320);
    expect(herd?.eggLay?.predatorProofed).toBe(true);
  });
});

describe('F-10 / F-11 settlement reputation, friction and pickups', () => {
  test('a spot egg sale lifts the elevator, not the processor', () => {
    const before = cleanEggLot(collectEggs(registered()));
    const sold = sellLivestockProduct(
      before,
      { product: 'eggs', quantity: 24 },
      { catalog, seed: SEED },
    );
    expect(sold.code).toBe('OK');
    const beforeElevator =
      before.reputation.counterparties.elevator?.saleRevenueCents ?? 0;
    const beforeProcessor =
      before.reputation.counterparties.processor?.score ?? 0;
    expect(
      sold.state.reputation.counterparties.elevator?.saleRevenueCents ?? 0,
    ).toBeGreaterThan(beforeElevator);
    expect(sold.state.reputation.counterparties.processor?.score).toBe(
      beforeProcessor,
    );
  });

  test('a processor egg sale publishes the pickup in the sales view', () => {
    const before = cleanEggLot(collectEggs(registered()));
    const sold = sellLivestockProduct(
      before,
      { product: 'eggs', quantity: 24, channel: 'processor' },
      { catalog, seed: SEED },
    );
    expect(sold.code).toBe('OK');
    const casts = sold.data as { scheduledId?: string };
    expect(casts.scheduledId).toBeDefined();
    const sales = buildSalesObservationSlices(sold.state);
    expect(sales?.scheduledPickups?.[0]?.id).toBe(casts.scheduledId);
  });
});
