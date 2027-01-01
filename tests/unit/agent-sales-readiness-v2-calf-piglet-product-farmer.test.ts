/**
 * Regression coverage for the calf-piglet-product sales-readiness v2 lens:
 * F-01 observation quote parity and livestock prioritisation,
 * F-02 cross-lot grade isolation,
 * F-03 per-herd weaned state,
 * F-04 young-stock sale opportunity,
 * F-05 non-saleable catalog livestock rows and dead mapping entries,
 * F-07 sow herds do not wean to piglet,
 * F-08 weaned premium recovered at sale.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { weightAtAgeKg } from '../../src/farmbench/engine/livestock-growth.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { visibleProfitOpportunities } from '../../src/farmbench/engine/profit-opportunities.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  isMappedLivestockProduct,
  speciesForLivestockProduct,
} from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();
let seq = 0;

async function call(
  session: ReturnType<typeof createSession>,
  name: string,
  args: Record<string, unknown>,
) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `calf-piglet-v2-${seq}`);
}

function beefCalfLot(patch: Record<string, unknown> = {}) {
  return {
    id: 'L-000A',
    productId: 'beef-calf',
    quantity: 2,
    unit: 'head',
    valueCents: 300_000,
    grade: 'A',
    origin: { herdId: 'H-X', day: 0, yearIndex: 0 },
    ...patch,
  } as FarmState['inventory'][number];
}

function cornLot(id: string) {
  return {
    id,
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 400_000,
    grade: 'US No. 1',
    moisturePct: 14,
    storageStructureId: 'elevator',
  } as FarmState['inventory'][number];
}

describe('F-01 observation quotes and prioritises young-stock lots', () => {
  test('beef-calf observation quote equals the settled priceCentsPerUnit', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          beefCalfLot(),
          cornLot('L-1001'),
          cornLot('L-1002'),
          cornLot('L-1003'),
          ...session.run.state.inventory,
        ],
      },
    } as unknown as typeof session.run;
    const observation = buildObservation(session.run.state as FarmState, {
      catalog,
    });
    const row = observation.sales?.saleableLots?.find(
      (candidate) => candidate.cropId === 'beef-calf',
    );
    expect(row).toBeDefined();
    expect(row?.netQuoteCentsPerUnit).toBe(150_000);
    // Livestock outranks the competing grain lots in the bounded slice.
    expect(observation.sales?.saleableLots?.[0]?.cropId).toBe('beef-calf');
    const sold = await call(session, 'sell_product', {
      product: 'beef-calf',
      quantity: 2,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as Record<string, unknown>;
    expect(row?.netQuoteCentsPerUnit).toBe(data['priceCentsPerUnit']);
  });
});

describe('F-02 cross-lot grade isolation', () => {
  test('a grade-C lot does not discount a grade-A lot sold first', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          beefCalfLot({ id: 'L-000A', grade: 'A', quantity: 2 }),
          beefCalfLot({
            id: 'L-000C',
            grade: 'C',
            quantity: 2,
            origin: { herdId: 'H-Y', day: 0, yearIndex: 0 },
          }),
          ...session.run.state.inventory,
        ],
      },
    } as unknown as typeof session.run;
    const first = await call(session, 'sell_product', {
      product: 'beef-calf',
      quantity: 2,
    });
    expect(first.code).toBe('OK');
    expect((first.data as Record<string, unknown>)['priceCentsPerUnit']).toBe(
      150_000,
    );
    const second = await call(session, 'sell_product', {
      product: 'beef-calf',
      quantity: 2,
    });
    expect(second.code).toBe('OK');
    expect((second.data as Record<string, unknown>)['priceCentsPerUnit']).toBe(
      108_000,
    );
  });
});

describe('F-03 per-herd weaned state is published', () => {
  test('get_observation and get_herd_status publish weanedHead and sale product', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: [
          ...session.run.state.livestock,
          {
            id: 'H-W',
            speciesId: 'beef_cow_calf',
            head: 6,
            valueCents: 900_000,
            feedReserveKg: 0,
            feedReserveValueCents: 0,
            waterReserveL: 0,
            healthPct: 100,
            productUnits: 0,
            manureKg: 0,
            daysSinceBirth: 200,
            avgWeightKg: 150,
            weanedHead: 6,
          },
        ],
      },
    } as unknown as typeof session.run;
    const observation = buildObservation(session.run.state as FarmState, {
      catalog,
    });
    const observedHerd = observation.herds.find((herd) => herd.id === 'H-W');
    expect(observedHerd?.weanedHead).toBe(6);
    expect(observedHerd?.weanedSaleProductId).toBe('beef-calf');
    const status = await call(session, 'get_herd_status', { herdId: 'H-W' });
    expect(status.code).toBe('OK');
    const row = (status.data as { herds?: Record<string, unknown>[] })
      .herds?.[0];
    expect(row?.['weanedHead']).toBe(6);
    expect(row?.['weanedSaleProductId']).toBe('beef-calf');
  });
});

describe('F-04 young-stock sale opportunity', () => {
  test('young_stock_sale is visible for a young-stock herd', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: [
          ...session.run.state.livestock,
          {
            id: 'H-YOUNG',
            speciesId: 'beef_cow_calf',
            head: 6,
            valueCents: 900_000,
            feedReserveKg: 0,
            feedReserveValueCents: 0,
            waterReserveL: 0,
            healthPct: 100,
            productUnits: 0,
            manureKg: 0,
            daysSinceBirth: 200,
            avgWeightKg: 150,
          },
        ],
      },
    } as unknown as typeof session.run;
    const opportunities = visibleProfitOpportunities(
      session.run.state as FarmState,
    );
    const lever = opportunities.find((item) => item.id === 'young_stock_sale');
    expect(lever).toBeDefined();
    expect(lever?.enablingTool).toContain('process_livestock');
    expect(lever?.enablingTool).toContain('sell_product');
    const observation = buildObservation(session.run.state as FarmState, {
      catalog,
    });
    expect(
      observation.opportunities.some((item) => item.id === 'young_stock_sale'),
    ).toBe(true);
  });
});

describe('F-05 non-saleable catalog livestock rows and dead mapping entries', () => {
  test('catalog livestock mappings are exhaustive and unsellable rows say so', async () => {
    expect(speciesForLivestockProduct('weaned_piglet')).toBeNull();
    expect(speciesForLivestockProduct('weaned_lamb')).toBeNull();
    expect(isMappedLivestockProduct('piglet')).toBe(true);
    expect(isMappedLivestockProduct('beef-calf')).toBe(true);
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    for (const product of ['hatchery-chick', 'semen-straw', 'manure']) {
      const result = await call(session, 'sell_product', {
        product,
        quantity: 1,
      });
      expect(result.code).toBe('NOT_FOR_SALE');
      const reason = (result.data as Record<string, unknown>)['reason'];
      expect(typeof reason).toBe('string');
    }
  });
});

describe('F-07 sow herds do not wean to piglet', () => {
  test('a sow herd is refused a weaned sale product', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: [
          ...session.run.state.livestock,
          {
            id: 'H-SOW',
            speciesId: 'swine',
            head: 6,
            sowHead: 5,
            valueCents: 300_000,
            feedReserveKg: 0,
            feedReserveValueCents: 0,
            waterReserveL: 0,
            healthPct: 100,
            productUnits: 0,
            manureKg: 0,
            daysSinceBirth: 30,
            avgWeightKg: 10,
          },
        ],
      },
    } as unknown as typeof session.run;
    const wean = await call(session, 'manage_livestock', {
      action: 'wean',
      herdId: 'H-SOW',
      headCount: 5,
    });
    expect(wean.code).toBe('WEAN_NOT_READY');
  });
});

describe('F-08 weaned premium is recovered at sale', () => {
  test('a weaned beef-calf lot sells at book value', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const beef = {
      id: 'H-BEEF',
      speciesId: 'beef_cow_calf',
      head: 6,
      valueCents: 900_000,
      feedReserveKg: 200,
      feedReserveValueCents: 2_000,
      waterReserveL: 200,
      healthPct: 100,
      productUnits: 0,
      manureKg: 0,
      daysSinceBirth: 200,
      avgWeightKg: weightAtAgeKg('beef_cow_calf', 200),
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: [...session.run.state.livestock, beef],
      },
    } as unknown as typeof session.run;
    const wean = await call(session, 'manage_livestock', {
      action: 'wean',
      herdId: 'H-BEEF',
      headCount: 6,
    });
    expect(wean.code).toBe('OK');
    const processed = await call(session, 'process_livestock', {
      herdId: 'H-BEEF',
      headCount: 6,
    });
    expect(processed.code).toBe('OK');
    const sold = await call(session, 'sell_product', {
      product: 'beef-calf',
      quantity: 6,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as Record<string, unknown>;
    expect(data['weanedHeadPremiumCents']).toBe(30_000);
    expect(data['revenueCents']).toBe(data['bookValueCents']);
    expect(data['revenueCents']).toBe(930_000);
  });
});
