/** Regressions for the agent-readiness v6 crops-only-farmer findings. */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { resolveEnablingTool } from '../../src/farmbench/engine/enabling-tool-aliases.ts';
import { postLedgerEntry } from '../../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { haulComplianceVerdict } from '../../src/farmbench/engine/scheduler/index.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { zoneStripsForField } from '../../src/farmbench/engine/spatial/grid-tick.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  cropMarginSummary,
  cropsOnlyOpeningState,
  DRIVER_BANDS,
  driverWithinBand,
} from '../../src/farmbench/runner/lifecycle-drivers.ts';
import { cropSaleRedirectFor } from '../../src/farmbench/tools/registry/market-sale-redirect.ts';
import {
  resolveSpotSaleLot,
  sellSpotToolEntries,
} from '../../src/farmbench/tools/registry/markets-tool-sell-spot.ts';
import { predictedHarvestMoistureFor } from '../../src/farmbench/tools/registry/w3-read-tools.ts';
import {
  findTool,
  providerVisibleTools,
} from '../../src/farmbench/tools/registry.ts';

const root = join(import.meta.dir, '../..');
const catalog = await loadCatalogBundle();
const SEED = 'v6-crops-only';

function invokeSellSpot(state: FarmState, args: Record<string, unknown>) {
  const entry = sellSpotToolEntries.find(
    (candidate) => candidate.tool.name === 'sell_spot',
  );
  if (entry === undefined) throw new Error('missing sell_spot');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function lot(
  overrides: Partial<FarmState['inventory'][number]> &
    Pick<
      FarmState['inventory'][number],
      'id' | 'productId' | 'quantity' | 'unit'
    >,
): FarmState['inventory'][number] {
  return {
    valueCents: overrides.quantity * 460,
    grade: 'US No. 1',
    moisturePct: 14,
    ...overrides,
  };
}

function withLots(state: FarmState, lots: FarmState['inventory']): FarmState {
  const productIds = new Set(lots.map((entry) => entry.productId));
  return {
    ...state,
    inventory: [
      ...state.inventory.filter((entry) => !productIds.has(entry.productId)),
      ...lots,
    ],
  };
}

function wetClimate(state: FarmState): FarmState {
  return {
    ...state,
    climate: {
      ...state.climate,
      regime: {
        id: 'R-CRO-WET',
        regimeId: 'wet',
        kind: 'wet',
        startedYearIndex: 0,
        startedDay: 1,
        endsYearIndex: 3,
        endsDay: 365,
        severity: 1,
      },
    },
  };
}

describe('CRO-05 crops-only split fields carry zone truth for their own acres', () => {
  test('each split field re-derives zones and grid from its own acreage', () => {
    const split = cropsOnlyOpeningState(buildStartingState(catalog));
    expect(split.fields).toHaveLength(2);
    for (const field of split.fields) {
      expect(field.acres).toBeGreaterThan(0);
      const zoneAcres = (field.zones ?? []).reduce(
        (total, zone) => total + zone.acres,
        0,
      );
      expect(zoneAcres).toBeLessThanOrEqual(field.acres + 0.01);
      expect(field.gridRef).toBeDefined();
      const strips = zoneStripsForField(
        { grid: field.gridRef as { rows: number; cols: number } },
        field.acres,
        field.zones ?? [],
      );
      expect(Object.keys(strips).length).toBeGreaterThan(0);
    }
  });
});

describe('CRO-06 sell_spot resolves one lot for the gate and settlement', () => {
  test('the lien gate names and guards the delivery-preferred elevator lot', () => {
    const base = buildStartingState(catalog);
    const bin = lot({
      id: 'L-CRO-BIN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      storageStructureId: 'bin-1',
    });
    const elevator = lot({
      id: 'L-CRO-ELEV',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      storageStructureId: 'elevator',
    });
    const state: FarmState = {
      ...withLots(base, [bin, elevator]),
      programsState: {
        applications: ['collateral_pledge:L-CRO-ELEV'],
        funds: {},
      },
    };
    const result = invokeSellSpot(state, {
      crop: 'corn',
      quantity: 100,
      enforceDelivery: true,
    });
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect((result.data as { lotId?: string }).lotId).toBe('L-CRO-ELEV');
  });

  test('the shared resolver prefers the elevator lot and honours a named lot', () => {
    const base = buildStartingState(catalog);
    const bin = lot({
      id: 'L-CRO-BIN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      storageStructureId: 'bin-1',
    });
    const elevator = lot({
      id: 'L-CRO-ELEV',
      productId: 'corn',
      quantity: 50,
      unit: 'bu',
      storageStructureId: 'elevator',
    });
    const state = withLots(base, [bin, elevator]);
    expect(resolveSpotSaleLot(state, 'corn', '', true)?.id).toBe('L-CRO-ELEV');
    expect(resolveSpotSaleLot(state, 'corn', 'L-CRO-BIN', true)?.id).toBe(
      'L-CRO-BIN',
    );
  });

  test('after a lien release the same call settles the elevator lot once', () => {
    const base = buildStartingState(catalog);
    const bin = lot({
      id: 'L-CRO-BIN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      storageStructureId: 'bin-1',
    });
    const elevator = lot({
      id: 'L-CRO-ELEV',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      storageStructureId: 'elevator',
    });
    const state = withLots(base, [bin, elevator]);
    const result = invokeSellSpot(state, {
      crop: 'corn',
      quantity: 100,
      enforceDelivery: true,
    });
    expect(result.code).toBe('OK');
    const remaining = result.state.inventory.find(
      (entry) => entry.id === 'L-CRO-ELEV',
    );
    expect(remaining?.quantity ?? 0).toBe(0);
    expect(
      result.state.inventory.find((entry) => entry.id === 'L-CRO-BIN')
        ?.quantity,
    ).toBe(100);
  });
});

describe('CRO-07 mixed-unit crop redirect', () => {
  test('mixed bushel and pound lots advertise both routes', () => {
    const base = buildStartingState(catalog);
    const state = withLots(base, [
      lot({
        id: 'L-SUN-BU',
        productId: 'sunflower',
        quantity: 10,
        unit: 'bu',
        storageStructureId: 'bin-1',
      }),
      lot({
        id: 'L-SUN-LB',
        productId: 'sunflower',
        quantity: 100,
        unit: 'lb',
        storageStructureId: 'bin-1',
      }),
    ]);
    const redirect = cropSaleRedirectFor(state, 'sunflower');
    expect(redirect.code).toBe('OK');
    expect(redirect.redirect).toContain('sell_spot');
    expect(redirect.redirect).toContain('sell_direct');
    expect(redirect.reason.toLowerCase()).toContain('mix');
    expect(redirect.unit).toBeUndefined();
  });

  test('bushel-only corn keeps the elevator route', () => {
    const base = buildStartingState(catalog);
    const state = withLots(base, [
      lot({
        id: 'L-CORN-BU',
        productId: 'corn',
        quantity: 10,
        unit: 'bu',
        storageStructureId: 'bin-1',
      }),
    ]);
    const redirect = cropSaleRedirectFor(state, 'corn');
    expect(redirect.redirect).toContain('sell_spot');
    expect(redirect.redirect).toContain('settle_elevator');
  });
});

describe('CRO-08 crop-loop enabling tools resolve to registered tools', () => {
  test('touched crop-loop files only publish registered enablingTool literals', () => {
    const names = new Set(providerVisibleTools().map((tool) => tool.name));
    const files = [
      'src/farmbench/engine/crop-completion-harvest.ts',
      'src/farmbench/engine/scheduler/index.ts',
      'src/farmbench/engine/market-sale-paths.ts',
    ];
    for (const file of files) {
      const source = readFileSync(join(root, file), 'utf8');
      for (const match of source.matchAll(/enablingTool:\s*'([^']+)'/g)) {
        const reference = match[1]?.split(/\s+action[:=]\s*/)[0] ?? '';
        const resolved = resolveEnablingTool(reference);
        expect(names.has(resolved), `${file}: ${match[1]}`).toBe(true);
      }
    }
  });

  test('haul compliance and BIN_FULL refuse with actionable registered tools', () => {
    for (const name of ['haul_load', 'resume_work_order', 'sell_spot']) {
      expect(findTool(name)).toBeDefined();
    }
    const base = buildStartingState(catalog);
    const order = {
      id: 'WO-HAUL',
      operation: 'haul',
      fieldId: base.fields[0]?.id ?? 'F-001',
      acres: 0,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'queued',
      progressPct: 0,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: null,
      lastProgressTick: null,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'haul_grain',
        lotId: 'L-1',
        bushels: 1600,
        dest: 'elevator',
      },
    } as WorkOrderState;
    const verdict = haulComplianceVerdict(base, order, undefined);
    expect(verdict.ok).toBe(false);
    const ref = verdict.data.enablingTool;
    expect(findTool(resolveEnablingTool(ref))).toBeDefined();
  });
});

describe('CRO-09 field-status moisture forecast reads the run climate', () => {
  test('a climate regime changes the seven-day harvest-moisture forecast', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    const corn = catalog.crops.crops.find((crop) => crop.id === 'corn');
    if (field === undefined || corn === undefined) {
      throw new Error('missing corn fixtures');
    }
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: corn.gdd.base_c ?? 8,
      gddTarget: corn.gdd.to_maturity_c_days ?? 1400,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: corn.yield_ceiling?.quantity ?? 900,
      yieldUnit: corn.base_price?.unit ?? 'bu',
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: corn.base_price?.amount_cents ?? 500,
        harvestCostCentsPerUnit: 10,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
    const withStand: FarmState = {
      ...base,
      clock: { ...base.clock, day: 200 },
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: { ...stand, stage: 'growing' as const } }
          : candidate,
      ),
    };
    const context = { catalog, seed: SEED };
    const plain = predictedHarvestMoistureFor(
      withStand,
      withStand.fields[0]!,
      context,
    );
    const wet = predictedHarvestMoistureFor(
      wetClimate(withStand),
      wetClimate(withStand).fields[0]!,
      context,
    );
    expect(plain).not.toBeNull();
    expect(wet).not.toBeNull();
    expect(wet?.pct).not.toBe(plain?.pct);
  });
});

describe('CRO-01 fixed-seed crops-only band evidence', () => {
  test('the band is provisional, names its fixed-seed generator and reconciles margins', () => {
    const band = DRIVER_BANDS.find((entry) => entry.driverId === 'crops_only');
    if (band === undefined) throw new Error('crops_only band missing');
    expect(band.basis).toBe('provisional-interim');
    expect(band.referenceGenerator).toBe('scripts/crops-only-reference.ts');
    expect(driverWithinBand('crops_only', 35_110_638, 12_000_000)).toBe(true);
    expect(driverWithinBand('crops_only', 35_110_638, 5_000_000)).toBe(false);

    const base = buildStartingState(catalog);
    const sold = postLedgerEntry(base.ledger, base.clock, 'crop margin probe', [
      { accountId: 'cash', direction: 'debit', amountCents: 1_050 },
      { accountId: 'crop_sales', direction: 'credit', amountCents: 1_000 },
      { accountId: 'gov_payments', direction: 'credit', amountCents: 50 },
    ]);
    const booked = postLedgerEntry(sold, base.clock, 'seed probe', [
      { accountId: 'seed', direction: 'debit', amountCents: 200 },
      { accountId: 'cash', direction: 'credit', amountCents: 200 },
    ]);
    const summary = cropMarginSummary({ ...base, ledger: booked });
    expect(summary.revenueCents).toBe(1_000);
    expect(summary.fsaPaymentsCents).toBe(50);
    expect(summary.seedCents).toBe(200);
    expect(summary.totalCostsCents).toBe(200);
    expect(summary.marginCents).toBe(850);
  });
});
