/** Wave B regressions: real producers for advertised sale paths and unit-safe root storage. */
import { describe, expect, test } from 'bun:test';
import { harvestQualityOverlay } from '../../../src/farmbench/engine/crop-quality.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { navFor } from '../../../src/farmbench/engine/state/nav.ts';
import type {
  FarmState,
  FieldState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-tools#Tool unit tests#wave-b-producers]]
/** Opens a dispatcher session with the supplied seed. */
async function sessionFor(seed: string): Promise<ToolSession> {
  return createSession(await createRun({ seed }));
}

/** Posts a balanced cash grant so capital tools can be exercised on day 1. */
function withCash(state: FarmState, amountCents: number): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, 'test grant', [
    { accountId: 'cash', direction: 'debit', amountCents },
    { accountId: 'owner_equity', direction: 'credit', amountCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Builds a representative sugar-beet harvest overlay from a seeded field. */
function sugarBeetStorageQuality(state: FarmState) {
  const field = state.fields[0] as FieldState;
  const stand = {
    cumulativeQuality: 0.92,
    plantingYear: 0,
  } as Pick<CropStand, 'cumulativeQuality' | 'plantingYear'>;
  const overlay = harvestQualityOverlay({
    cropId: 'sugar_beet',
    stand,
    field: {
      ...field,
      soil: { ...field.soil, nitrogenKgHa: 120, waterMm: 40 },
    },
    daysDelayed: 3,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
  return overlay;
}

describe('Wave B: dead sale paths and unit mismatches', () => {
  test('a processing action mints a lot that sell_product accepts', async () => {
    const session = await sessionFor('wave-b-process-layer');
    const processed = await invokeTool(session, 'process_livestock', {
      herdId: 'H-001',
      headCount: 2,
      product: 'spent-hens',
      priceCentsPerHead: 1_000_000,
    });
    expect(processed.code).toBe('OK');
    const minted = processed.data as {
      lotId: string;
      productId: string;
      quantity: number;
      unit: string;
      valueCents: number;
      ignoredArgs?: readonly string[];
    };
    expect(minted.productId).toBe('spent-hens');
    expect(minted.unit).toBe('head');
    expect(minted.quantity).toBe(2);
    expect(minted.valueCents).toBe(2 * 150);
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.id === minted.lotId,
    );
    expect(lot?.productId).toBe('spent-hens');
    expect(lot?.valueCents).toBe(2 * 150);

    const cashBefore = session.run.state.finance.cashCents;
    const sold = await invokeTool(session, 'sell_product', {
      product: 'spent-hens',
      quantity: 2,
    });
    expect(sold.code).toBe('OK');
    const saleData = sold.data as {
      quantitySold: number;
      revenueCents: number;
    };
    expect(saleData.quantitySold).toBe(2);
    expect(saleData.revenueCents).toBeGreaterThan(0);
    expect(session.run.state.finance.cashCents).toBeGreaterThan(cashBefore);
    expect(
      session.run.state.inventory.find((candidate) => candidate.id === lot?.id)
        ?.quantity,
    ).toBe(0);
  }, 120_000);

  test('a weight-priced meat lot is minted with catalog-derived pounds', async () => {
    const session = await sessionFor('wave-b-process-feedlot');
    const bought = await invokeTool(session, 'buy_livestock', {
      speciesId: 'feedlot',
      head: 2,
    });
    expect(bought.code).toBe('OK');
    const herdId = (bought.data as { herdId: string }).herdId;
    const processed = await invokeTool(session, 'process_livestock', {
      herdId,
      headCount: 1,
      product: 'graded-carcass',
    });
    expect(['OK', 'STANDSTILL_BLOCK']).toContain(processed.code);
    if (processed.code !== 'OK') return;
    const minted = processed.data as {
      productId: string;
      quantity: number;
      unit: string;
      valueCents: number;
    };
    expect(minted.productId).toBe('graded-carcass');
    expect(minted.unit).toBe('lb');
    expect(minted.quantity).toBeGreaterThan(0);
    expect(minted.valueCents).toBe(minted.quantity * 210);
    const sold = await invokeTool(session, 'sell_product', {
      product: 'graded-carcass',
      quantity: minted.quantity,
    });
    expect(sold.code).toBe('OK');
  }, 120_000);

  test('eggs and wool cannot be relabelled as spent-hens or lamb', async () => {
    const session = await sessionFor('wave-b-relabel');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((herd) =>
          herd.id === 'H-001'
            ? {
                ...herd,
                productUnits: 153,
                productUnitsByProductId: { eggs: 153 },
              }
            : herd,
        ),
      },
    };
    const bad = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: 'H-001',
      product: 'spent-hens',
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
    expect(
      session.run.state.inventory.some((lot) => lot.productId === 'spent-hens'),
    ).toBe(false);
    const deadSale = await invokeTool(session, 'sell_product', {
      product: 'spent-hens',
      quantity: 1,
    });
    expect(deadSale.code).toBe('INSUFFICIENT_INVENTORY');
    const eggCollect = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: 'H-001',
      product: 'eggs',
    });
    expect(eggCollect.code).toBe('OK');
    const herdAfter = session.run.state.livestock.find(
      (herd) => herd.id === 'H-001',
    );
    expect(herdAfter?.productUnits).toBe(0);
    expect(herdAfter?.productUnitsByProductId?.['eggs']).toBe(0);

    const bought = await invokeTool(session, 'buy_livestock', {
      speciesId: 'sheep',
      head: 8,
    });
    expect(bought.code).toBe('OK');
    const sheepId = (bought.data as { herdId: string }).herdId;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((herd) =>
          herd.id === sheepId
            ? {
                ...herd,
                productUnits: 50,
                productUnitsByProductId: { wool: 50 },
              }
            : herd,
        ),
      },
    };
    const badLamb = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: sheepId,
      product: 'lamb',
    });
    expect(badLamb.code).toBe('VALIDATION_ERROR');
    const wool = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: sheepId,
      product: 'wool',
    });
    expect(wool.code).toBe('OK');
    expect(
      session.run.state.inventory.some((lot) => lot.productId === 'lamb'),
    ).toBe(false);
  }, 120_000);

  test('a sugar-beet lot stores with curing quality and a dated record', async () => {
    const session = await sessionFor('wave-b-beet-storage');
    const overlay = sugarBeetStorageQuality(session.run.state);
    const quality = overlay.quality;
    if (quality === undefined) throw new TypeError('no beet storage quality');
    expect(quality.storability).toBeGreaterThan(0);
    expect(quality.curingDays).toBeGreaterThanOrEqual(10);
    expect(quality.storageLossPct).toBe(0);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-BEET',
            productId: 'sugar_beet',
            quantity: 10,
            unit: 't',
            valueCents: 480_000,
            storageQuality: quality,
          },
        ],
      },
    };
    const stored = await invokeTool(session, 'store_root_crop', {
      lotId: 'L-BEET',
    });
    expect(stored.code).toBe('OK');
    const data = stored.data as {
      createdStructure: boolean;
      storedYearIndex: number;
      storedDay: number;
      quantityCwt: number;
    };
    expect(data.createdStructure).toBe(true);
    expect(data.quantityCwt).toBeGreaterThan(200);
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.id === 'L-BEET',
    );
    expect(lot?.storageStructureId).toBeDefined();
    expect(lot?.storageQuality?.storedYearIndex).toBe(
      session.run.state.clock.yearIndex,
    );
    expect(lot?.storageQuality?.storedDay).toBe(session.run.state.clock.day);
  }, 120_000);

  test('a perennial block is NAV-bearing and harvests into a saleable lot', async () => {
    const session = await sessionFor('wave-b-perennial');
    session.run = {
      ...session.run,
      state: withCash(session.run.state, 100_000_000),
    };
    const navBefore = navFor(session.run.state, 'holding').cents;
    const established = await invokeTool(session, 'establish_perennial_block', {
      fieldId: 'F-001',
      cropId: 'apple',
      trainingSystem: 'open_center',
    });
    expect(established.code).toBe('OK');
    const asset = session.run.state.structures.find(
      (candidate) => candidate.id === 'PERENNIAL-F-001',
    );
    expect(asset?.resaleValueCents).toBeGreaterThan(0);
    expect(navFor(session.run.state, 'holding').cents).toBeGreaterThanOrEqual(
      navBefore,
    );

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, yearIndex: 4 },
      },
    };
    const harvested = await invokeTool(session, 'harvest_perennial_block', {
      fieldId: 'F-001',
    });
    expect(harvested.code).toBe('OK');
    const fruit = harvested.data as {
      lotId: string;
      cropId: string;
      quantityLb: number;
      valueCents: number;
    };
    expect(fruit.cropId).toBe('apple');
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.id === fruit.lotId,
    );
    expect(lot?.productId).toBe('apple');
    expect(lot?.unit).toBe('lb');
    expect(lot?.quantity).toBeGreaterThan(0);
    expect(lot?.valueCents).toBeGreaterThan(0);
    expect(
      session.run.state.fields.find((field) => field.id === 'F-001')
        ?.perennialBlock?.yieldHistory.length,
    ).toBe(1);
    const sale = await invokeTool(session, 'sell_product', {
      product: 'apple',
      quantity: 1,
    });
    expect(sale.code).toBe('VALIDATION_ERROR');
    expect((sale.data as { redirect?: readonly string[] }).redirect).toContain(
      'sell_spot',
    );

    const removed = await invokeTool(session, 'remove_perennial_block', {
      fieldId: 'F-001',
    });
    expect(removed.code).toBe('OK');
    expect(
      (removed.data as { salvageValueCents: number }).salvageValueCents,
    ).toBeGreaterThan(0);
    expect(
      session.run.state.structures.some(
        (candidate) => candidate.id === 'PERENNIAL-F-001',
      ),
    ).toBe(false);
  }, 120_000);
});
