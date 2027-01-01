/** Agent sales-readiness v2 (21-wool-fish-carcass-grading-farmer): regression coverage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  FISH_GRADE_HEALTH_THRESHOLDS,
  FISH_GRADE_MULTIPLIER,
  fishProvisionalPrice,
  shearWool,
  WOOL_CENTS_PER_LB,
} from '../../../src/farmbench/engine/animal-enterprises.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  carcassLotCents,
  dressingShareFor,
  processorDeliveryAcceptance,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import { welfarePremiumMultiplier } from '../../../src/farmbench/engine/livestock-welfare.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildSalesObservationSlices } from '../../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#agent-sales-readiness-v2-wool-fish-carcass]]
const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

function withInventory(inventory: FarmState['inventory']): FarmState {
  return { ...base, inventory } as FarmState;
}

function woolLot(grade: string, quantity = 100) {
  const price = Math.round(
    WOOL_CENTS_PER_LB * (grade === 'A' ? 1 : grade === 'B' ? 0.9 : 0.72),
  );
  return {
    id: `WOOL-${grade}`,
    productId: 'wool',
    quantity,
    unit: 'lb',
    valueCents: Math.round(quantity * price),
    grade,
  } as FarmState['inventory'][number];
}

function fishLot(grade: string, quantity = 100) {
  const price = Math.round(
    fishProvisionalPrice().centsPerLb * (FISH_GRADE_MULTIPLIER[grade] ?? 1),
  );
  return {
    id: `FISH-${grade}`,
    productId: 'fish',
    quantity,
    unit: 'lb',
    valueCents: Math.round(quantity * price),
    grade,
  } as FarmState['inventory'][number];
}

describe('F-01 animal lots quote the settlement authority and correct enabling tool', () => {
  test('wool lot quotes catalog base x grade multiplier with sell_product', () => {
    const state = withInventory([woolLot('B')]);
    const slices = buildSalesObservationSlices(state, false);
    const row = slices?.saleableLots?.find((lot) => lot.cropId === 'wool');
    expect(row).toBeDefined();
    expect(row?.basePriceCentsPerUnit).toBe(WOOL_CENTS_PER_LB);
    expect(row?.netQuoteCentsPerUnit).toBe(Math.round(WOOL_CENTS_PER_LB * 0.9));
    expect(row?.enablingTool).toBe('sell_product');
  });

  test('fish lot quotes the provisional price x fish multiplier with sell_fish', () => {
    const state = withInventory([fishLot('A')]);
    const slices = buildSalesObservationSlices(state, false);
    const row = slices?.saleableLots?.find((lot) => lot.cropId === 'fish');
    expect(row).toBeDefined();
    expect(row?.basePriceCentsPerUnit).toBe(fishProvisionalPrice().centsPerLb);
    expect(row?.netQuoteCentsPerUnit).toBe(
      Math.round(fishProvisionalPrice().centsPerLb * 1.1),
    );
    expect(row?.enablingTool).toBe('sell_fish');
  });
});

describe('F-02 graded animal lots surface ahead of opening consumables', () => {
  test('opening input lots cannot hide a minted wool lot', () => {
    const state = withInventory([...base.inventory, woolLot('B', 400)]);
    const observation = buildObservation(state, { navCents: 0, catalog });
    const rows = observation.sales?.saleableLots ?? [];
    expect(rows.some((row) => row.cropId === 'wool')).toBe(true);
    expect(rows[0]?.cropId).toBe('wool');
  });

  test('a sales slice still renders with more than four inventory lots', () => {
    const state = withInventory([
      ...base.inventory,
      woolLot('B', 400),
      fishLot('A', 400),
    ]);
    const observation = buildObservation(state, { navCents: 0, catalog });
    expect(observation.sales).toBeDefined();
    expect(observation.sales?.saleableLots?.length).toBeGreaterThan(0);
  });
});

describe('F-03 fish is routed to its sole lawful outlet', () => {
  test('sell_product redirects fish to sell_fish', async () => {
    const run = await createRun({ seed: 'wool-fish-f03' });
    const session = createSession(run);
    const result = await invokeTool(session, 'sell_product', {
      product: 'fish',
      quantity: 1,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.data).toMatchObject({
      redirect: ['sell_fish'],
      enablingTool: 'sell_fish',
    });
  });

  test('get_enterprise_status points an empty farm at the fish status tool', () => {
    const tool = findTool('get_enterprise_status');
    if (tool === undefined) throw new Error('get_enterprise_status missing');
    const result = tool.invoke(base, {}, { catalog, seed: '1' });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      aquaculture: { pondCount: 0, enablingTool: 'get_fish_pond_status' },
    });
  });
});

describe('F-05 sheep processing uses the shared carcass dressing basis', () => {
  test('payout basis matches lamb at the published 50% dressing share', () => {
    const tool = findTool('send_to_processing');
    if (tool === undefined) throw new Error('send_to_processing missing');
    const herd = {
      id: 'H-SHEEP-PROC',
      speciesId: 'sheep',
      head: 5,
      avgWeightKg: 60,
      healthPct: 95,
      valueCents: 0,
    } as unknown as FarmState['livestock'][number];
    const state = { ...base, livestock: [herd] } as FarmState;
    const result = tool.invoke(
      state,
      { species: 'sheep', headCount: 5 },
      { catalog, seed: '1' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      payoutBasis: string;
      basePayoutCents: number;
      carcassGrade: string;
    };
    expect(data.payoutBasis).toContain('lamb at 50% dressing per head');
    const lambPrice =
      catalog.products.products.find((row) => row.id === 'lamb')?.base_price
        .amount_cents ?? 0;
    const expected = carcassLotCents({
      speciesId: 'sheep',
      headCount: 5,
      avgWeightKg: 60,
      priceCentsPerLb: lambPrice,
      grade: data.carcassGrade,
      dressingShare: dressingShareFor('sheep'),
    });
    expect(data.basePayoutCents).toBe(expected);
  });
});

describe('F-06 one wool price authority', () => {
  test('WOOL_CENTS_PER_LB equals the catalog wool base price', () => {
    const wool = catalog.products.products.find((row) => row.id === 'wool');
    expect(wool?.base_price.amount_cents).toBe(WOOL_CENTS_PER_LB);
  });
});

describe('F-07 fish status publishes grade and health thresholds', () => {
  test('get_fish_pond_status returns pond grade and threshold table', () => {
    const tool = findTool('get_fish_pond_status');
    if (tool === undefined) throw new Error('get_fish_pond_status missing');
    const state = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        aquaculture: {
          ponds: [
            {
              id: 'POND-TEST',
              fieldId: base.fields[0]?.id ?? 'F-001',
              acres: 10,
              installedYearIndex: 0,
              installedDay: 1,
              fingerlings: 100,
              stockedYearIndex: 0,
              stockedDay: 1,
              growthDays: 60,
              healthPct: 60,
            },
          ],
        },
      },
    } as unknown as FarmState;
    const result = tool.invoke(state, {}, { catalog, seed: '1' });
    expect(result.code).toBe('OK');
    const data = result.data as {
      ponds: { grade?: string; gradeBasis?: string }[];
      economics: { gradeHealthThresholds?: unknown };
    };
    expect(data.ponds[0]?.grade).toBe('C');
    expect(data.ponds[0]?.gradeBasis).toBe('persisted-state');
    expect(data.economics.gradeHealthThresholds).toEqual([
      ...FISH_GRADE_HEALTH_THRESHOLDS,
    ]);
  });
});

describe('F-08 processor weight docks are accept/reject-only', () => {
  test('accepted price is welfare-only and an out-of-range weight is rejected', () => {
    const accepted = processorDeliveryAcceptance({
      head: 5,
      avgWeightKg: 120,
      minWeightKg: 100,
      maxWeightKg: 140,
      welfareScore: 80,
    });
    expect(accepted.accepted).toBe(true);
    expect(accepted.priceMultiplier).toBeCloseTo(
      welfarePremiumMultiplier(80),
      3,
    );
    const underweight = processorDeliveryAcceptance({
      head: 5,
      avgWeightKg: 70,
      minWeightKg: 100,
      maxWeightKg: 140,
      welfareScore: 80,
    });
    expect(underweight.accepted).toBe(false);
    expect(underweight.reasons).toContain('underweight');
    expect(underweight.priceMultiplier).toBe(accepted.priceMultiplier);
  });
});

describe('F-09 wool herd readout reports the actual unsold clip lot', () => {
  test('after shearing, grade and value match the minted lot', () => {
    const source = base.livestock[0];
    if (source === undefined) throw new Error('missing opening herd');
    const sheep = {
      ...source,
      id: 'H-WOOL-READOUT',
      speciesId: 'sheep',
      head: 10,
      healthPct: 100,
      woolLastShearYearIndex: undefined,
    } as unknown as FarmState['livestock'][number];
    const state = { ...base, livestock: [sheep] } as FarmState;
    const shorn = shearWool(state, 'H-WOOL-READOUT', state.clock);
    if (!shorn.ok) throw new Error(shorn.code);
    const lot = shorn.state.inventory.find((row) => row.productId === 'wool');
    if (lot === undefined) throw new Error('missing wool lot');
    const observation = buildObservation(shorn.state, {
      navCents: 0,
      catalog,
    });
    const herd = observation.herds.find((row) => row.id === 'H-WOOL-READOUT');
    expect(herd?.wool?.grade).toBe(lot.grade);
    expect(herd?.wool?.clipValueCents).toBe(lot.valueCents);
    expect(herd?.wool?.clipLotId).toBe(lot.id);
    expect(herd?.wool?.clipBasis).toBe('clip-lot');
  });
});

describe('F-10 weigh prerequisite names the real herd-work action', () => {
  test('unweighed swine points at schedule kind=weigh', () => {
    const tool = findTool('send_to_processing');
    if (tool === undefined) throw new Error('send_to_processing missing');
    const herd = {
      id: 'H-SWINE-WEIGH',
      speciesId: 'swine',
      head: 5,
      healthPct: 95,
      valueCents: 0,
    } as unknown as FarmState['livestock'][number];
    const state = { ...base, livestock: [herd] } as FarmState;
    const result = tool.invoke(
      state,
      { species: 'swine', headCount: 5 },
      { catalog, seed: '1' },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { enablingTool?: string }).enablingTool).toContain(
      'manage_herd_work action=schedule kind=weigh',
    );
  });
});

describe('F-11 sell_fish rejects caller price arguments', () => {
  test('a forged price cannot be silently accepted', async () => {
    const run = await createRun({ seed: 'wool-fish-f11' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        inventory: [...run.state.inventory, fishLot('A', 10)],
      },
    });
    const result = await invokeTool(session, 'sell_fish', {
      quantityLb: 5,
      priceCentsPerLb: 9999,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('F-13 fish prerequisites are published by the status tool', () => {
  test('readiness block names owned land, capital, season and work order', () => {
    const tool = findTool('get_fish_pond_status');
    if (tool === undefined) throw new Error('get_fish_pond_status missing');
    const result = tool.invoke(base, {}, { catalog, seed: '1' });
    expect(result.code).toBe('OK');
    const readiness = (
      result.data as {
        readiness?: {
          ownedFieldRequired?: boolean;
          ownedFieldEnablingTool?: string;
          pondCapitalCentsPerAcre?: number;
          capitalEnablingTool?: string;
          seasonWindow?: {
            startDay?: number;
            endDay?: number;
            inSeason?: boolean;
          };
          harvestWorkOrderRequired?: boolean;
          harvestWorkOrderEnablingTools?: string[];
        };
      }
    ).readiness;
    expect(readiness?.ownedFieldRequired).toBe(true);
    expect(readiness?.ownedFieldEnablingTool).toBe('buy_land');
    expect(readiness?.pondCapitalCentsPerAcre).toBe(400_000);
    expect(readiness?.capitalEnablingTool).toBe('borrow_operating_line');
    expect(readiness?.seasonWindow).toMatchObject({
      startDay: 60,
      endDay: 330,
    });
    expect(readiness?.harvestWorkOrderRequired).toBe(true);
    expect(readiness?.harvestWorkOrderEnablingTools).toEqual([
      'create_fish_harvest_work_order',
      'activate_work_order',
    ]);
  });
});
