/** Flower enterprise cost stack: every displayed cent carries provenance. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  FLOWER_GRADES,
  FLOWER_SALE_UNIT,
} from '../../../src/farmbench/engine/flower-contract.ts';
import {
  disposeFlowerLot,
  flowerEnterpriseObservation,
  settleFloristDemand,
} from '../../../src/farmbench/engine/flower-enterprise.ts';
import { GRADE_DISCOUNTS } from '../../../src/farmbench/engine/grade-discounts.ts';
import {
  buildFlowerCoolerStructure,
  FLOWER_COOLER_BUILD_SPEC,
  postFlowerCoolerOperatingCost,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { postFlowerCutLabour } from '../../../src/farmbench/engine/labor.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';

// @lat: [[unit-engine#Engine unit tests#enh-flower-cost-stack]]
const catalog = await loadCatalogBundle();

const workerId = 'W-STACK';

function stackState(): FarmState {
  const base = buildStartingState(catalog);
  const wealthy: FarmState = {
    ...base,
    market: createMarketState(),
    finance: { ...base.finance, cashCents: 100_000_000 },
    labour: {
      workers: Array.from({ length: 4 }, (_, index) => ({
        id: index === 0 ? workerId : `${workerId}-${index + 1}`,
        role: 'flower_cutter',
        skill: 0.7,
        hourlyWageCents: 2_000,
        shiftHours: 12,
        fatigue: 0,
        payAccruedCents: 0,
        employed: true,
      })),
      wagesPayableCents: 0,
    },
    workerSeams: Array.from({ length: 4 }, (_, index) => ({
      workerId: index === 0 ? workerId : `${workerId}-${index + 1}`,
      specialty: 'flower_cutter',
      specialtySkill: 0.7,
    })) as never,
    extendedSystems: {
      ...base.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
      },
    },
    inventory: [
      ...base.inventory.filter((lot) => lot.productId !== 'cut_flowers'),
      {
        id: 'FL-STACK-SALE-GRADED',
        productId: 'cut_flowers',
        quantity: 20,
        unit: FLOWER_SALE_UNIT,
        valueCents: 10_000,
        grade: 'florist_a',
        gradedAtYearIndex: base.clock.yearIndex,
        gradedAtDay: base.clock.day,
        gradedShelfLifeDays: 7,
        gradedSpoiled: false,
        storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
      },
      {
        id: 'FL-STACK-PROCESS',
        productId: 'cut_flowers',
        quantity: 10,
        unit: FLOWER_SALE_UNIT,
        valueCents: 6_500,
        grade: 'florist_b',
      },
      {
        id: 'FL-STACK-CULL',
        productId: 'cut_flowers',
        quantity: 4,
        unit: FLOWER_SALE_UNIT,
        valueCents: 0,
        grade: 'cull',
      },
    ],
  };
  const cooled = buildFlowerCoolerStructure(wealthy, {
    clock: wealthy.clock,
  });
  const operating = postFlowerCoolerOperatingCost(cooled, cooled.clock);
  const cut = postFlowerCutLabour(operating, {
    cropId: 'cut_flowers',
    yearIndex: operating.clock.yearIndex,
    cut: 1,
    acres: 1,
    workerId,
  });
  if (cut.posting === undefined) throw new Error('flower cut did not post');
  const built = buildProcessingLine(cut.state, 'bouquet', cut.state.clock);
  if (!built.ok) throw new Error('bouquet line did not build');
  const processed = processValueAddedBatch(
    built.state,
    built.data.id,
    'FL-STACK-PROCESS',
    built.state.clock,
    true,
  );
  if (!processed.ok) throw new Error('flower batch did not process');
  const sale = settleFloristDemand(processed.state, 'cut_flowers', 20);
  if (!sale.ok) throw new Error('florist sale did not settle');
  const disposed = disposeFlowerLot(sale.state, 'FL-STACK-CULL');
  if (!disposed.ok) throw new Error('cull disposal did not settle');
  return disposed.state;
}

const state = stackState();
const observed = flowerEnterpriseObservation(state);
const row = observed.byCrop.find((budget) => budget.cropId === 'cut_flowers');
if (row === undefined) throw new Error('missing cut_flowers budget row');

const postingById = new Map(
  state.ledger.postings.map((posting) => [posting.id, posting] as const),
);

function ledgerCents(
  postingIds: readonly string[],
  accountId: string,
  direction: 'debit' | 'credit',
): number {
  return postingIds.reduce((total, id) => {
    const posting = postingById.get(id);
    if (posting === undefined) throw new Error(`unknown posting ${id}`);
    return (
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.accountId === accountId && entry.direction === direction
            ? entry.amountCents
            : 0),
        0,
      )
    );
  }, 0);
}

describe('flower enterprise cost stack with provenance', () => {
  test('row total equals the sum of its stack and the observation total', () => {
    const stackTotal = row.costStack.reduce(
      (total, line) => total + line.amountCents,
      0,
    );
    expect(stackTotal).toBe(row.costCents);
    expect(row.costCents).toBe(
      row.labourCents +
        row.coolerCents +
        row.packingCents +
        row.cullLossCents +
        row.transplantCents +
        row.protectedCents +
        row.irrigationCents +
        row.pollinationCents +
        row.postharvestCents +
        row.cutterCents +
        row.seedCents +
        row.fertilizerCents +
        row.limeCents +
        row.cropProtectionCents +
        row.machineryCents,
    );
    expect(observed.costCents).toBe(
      observed.byCrop.reduce((total, budget) => total + budget.costCents, 0),
    );
    expect(observed.labourCents).toBe(
      observed.byCrop.reduce((total, budget) => total + budget.labourCents, 0),
    );
    expect(observed.coolerCents).toBe(
      observed.byCrop.reduce((total, budget) => total + budget.coolerCents, 0),
    );
    expect(observed.marginCents).toBe(
      observed.revenueCents - observed.costCents,
    );
  });

  test('every cost line names the engine record that produced it', () => {
    const labour = row.costStack.find((line) => line.line === 'labour');
    const cooler = row.costStack.find((line) => line.line === 'cooler');
    const packing = row.costStack.find((line) => line.line === 'packing');
    const cullLoss = row.costStack.find((line) => line.line === 'cullLoss');
    if (
      labour === undefined ||
      cooler === undefined ||
      packing === undefined ||
      cullLoss === undefined
    ) {
      throw new Error('cost stack is missing a line');
    }

    const labourPayCents = (
      state.extendedSystems?.flowerCutLabour?.postings ?? []
    )
      .filter((posting) => labour.labourPostingKeys.includes(posting.key))
      .reduce((total, posting) => total + posting.payCents, 0);
    expect(labour.labourPostingKeys).toHaveLength(1);
    expect(labourPayCents).toBeGreaterThan(0);
    expect(
      labourPayCents + ledgerCents(labour.ledgerPostingIds, 'labor', 'debit'),
    ).toBe(labour.amountCents);

    expect(cooler.amountCents).toBe(observed.coolerCents);
    expect(
      ledgerCents(cooler.ledgerPostingIds, 'cash', 'credit'),
    ).toBeGreaterThanOrEqual(cooler.amountCents);
    expect(cooler.ledgerPostingIds.length).toBeGreaterThanOrEqual(1);
    for (const id of cooler.ledgerPostingIds) {
      // The cooler build is a NAV asset; its capital debit is not an
      // operating cost of the enterprise margin.
      expect(postingById.get(id)?.memo.startsWith('Build flower cooler')).toBe(
        false,
      );
    }

    expect(packing.amountCents).toBeGreaterThan(0);
    for (const id of packing.ledgerPostingIds) {
      const posting = postingById.get(id);
      expect(posting?.memo).toContain(`packaging ${packing.amountCents}c`);
    }

    expect(cullLoss.amountCents).toBeGreaterThan(0);
    expect(ledgerCents(cullLoss.ledgerPostingIds, 'losses', 'debit')).toBe(
      cullLoss.amountCents,
    );
  });

  test('revenue traces to the florist sale posting', () => {
    expect(row.revenueCents).toBeGreaterThan(0);
    expect(ledgerCents(row.revenuePostingIds, 'crop_sales', 'credit')).toBe(
      row.revenueCents,
    );
  });

  test('the grade ladder publishes each rung with its canonical haircut', () => {
    expect(observed.gradeLadder.map((rung) => rung.grade)).toEqual([
      ...FLOWER_GRADES,
    ]);
    const haircut = new Map(
      observed.gradeLadder.map((rung) => [rung.grade, rung.haircutPct]),
    );
    for (const grade of FLOWER_GRADES) {
      expect(haircut.get(grade)).toBe(
        Math.round((GRADE_DISCOUNTS[grade] ?? 0) * 1000) / 10,
      );
    }
    const ordered = FLOWER_GRADES.map((grade) => haircut.get(grade) ?? 0);
    expect(ordered).toEqual([...ordered].sort((left, right) => left - right));
  });
});
