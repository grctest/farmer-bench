/**
 * Entity-readiness regressions for the flower grading and packing line.
 * Covers the value-added flower_grading_line profile, the bench cull refusal,
 * bench economics, cooler-aware graded shelf life, the florist-sale grading
 * gate, grading idempotency, packing cost/shelf-life, observation grade
 * counts and benchmark provenance stamps.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advanceStoredCropQuality } from '../../../src/farmbench/engine/crop-quality.ts';
import { FLOWER_SALE_UNIT } from '../../../src/farmbench/engine/flower-contract.ts';
import {
  buildFlowerCoolerStructure,
  FLOWER_COOLER_BUILD_SPEC,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  buildPostharvestLine,
  flowerGradingMarginPerBunch,
  POSTHARVEST_LINES,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  PROCESSING_LINES,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function richState(): FarmState {
  const base = buildStartingState(catalog);
  const funding = 200_000_000;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: funding },
    { accountId: 'owner_equity', direction: 'credit', amountCents: funding },
  ]);
  return {
    ...base,
    ledger,
    market: createMarketState(),
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function flowerQuality(grade = 'florist_a') {
  return {
    grade,
    turgorPct: 92,
    stemLengthCm: 60,
    bloomCount: 5,
    damagePct: 2,
    initialVaseLifeDays: 7,
    remainingVaseLifeDays: 7,
  } as const;
}

function flowerLot(
  id: string,
  quantity: number,
  overrides: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'cut_flowers',
    quantity,
    unit: FLOWER_SALE_UNIT,
    valueCents: quantity * 650,
    grade: 'florist_a',
    storageQuality: {
      handlingClass: 'ornamental',
      flowerQuality: flowerQuality(),
    },
    ...overrides,
  } as FarmState['inventory'][number];
}

function withLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

function flowerBench(state: FarmState): { state: FarmState; lineId: string } {
  const built = buildPostharvestLine(state, 'flower_grading', state.clock);
  if (!built.ok) throw new TypeError('flower bench build failed');
  const lineId = built.state.extendedSystems?.postharvest?.lines.at(-1)?.id;
  if (lineId === undefined) throw new TypeError('flower bench missing');
  return { state: built.state, lineId };
}

function coolerState(state: FarmState): FarmState {
  return buildFlowerCoolerStructure(state, { clock: state.clock });
}

function coolFlowerLot(
  state: FarmState,
  id: string,
  quantity: number,
): FarmState['inventory'][number] {
  return flowerLot(id, quantity, {
    storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
    storageQuality: {
      handlingClass: 'ornamental',
      holdingMode: 'cooler',
      storedYearIndex: state.clock.yearIndex,
      storedDay: state.clock.day,
      flowerQuality: flowerQuality(),
    },
  });
}

function invokeTool(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool missing`);
  return tool.invoke(state, args, {
    catalog,
    seed: 'flower-grading-line-readiness',
  });
}

describe('flower grading line entity readiness', () => {
  test('FG-01 the value-added flower_grading_line covers grade, cool and pack', () => {
    const profile = PROCESSING_LINES.flower_grading_line;
    expect(profile.label).toBe('Flower bunch grading / cooling / packing line');
    expect(profile.stages).toEqual(['grade', 'cool', 'pack']);
    expect(profile.capacityBunchesPerDay).toBe(300);
    expect(profile.inputProductId).toBe('flower');
    expect(profile.inputAliases).toEqual(['cut_flowers', 'sunflower_flowers']);

    const state = richState();
    const built = buildProcessingLine(
      state,
      'flower_grading_line',
      state.clock,
    );
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('flower_grading_line build failed');
    const structure = built.state.structures.find(
      (candidate) => candidate.id === built.data.id,
    );
    expect(structure?.capacityUnit).toBe('bunches/day');
    expect(structure?.capacity).toBe(300);
    expect(() => assertStateInvariants(built.state)).not.toThrow();
    expect(
      buildProcessingLine(built.state, 'flower_grading_line', state.clock),
    ).toMatchObject({ ok: false, code: 'ALREADY_INSTALLED' });

    const lot = flowerLot('FL-VA', 20);
    const withRaw = withLot(built.state, lot);
    const batch = processValueAddedBatch(
      withRaw,
      built.data.id,
      'FL-VA',
      withRaw.clock,
    );
    expect(batch.ok).toBe(true);
    if (!batch.ok) throw new TypeError('flower_grading_line batch failed');
    expect(
      batch.state.inventory.some((candidate) =>
        candidate.productId.startsWith('processed_flower_grading_line'),
      ),
    ).toBe(true);
    expect(() => assertStateInvariants(batch.state)).not.toThrow();
  });

  test('FG-02 the bench refuses a cull bunch without minting a graded lot', () => {
    const { state, lineId } = flowerBench(richState());
    const cull = flowerLot('FL-CULL', 10, {
      grade: 'cull',
      storageQuality: {
        handlingClass: 'ornamental',
        flowerQuality: flowerQuality('cull'),
      },
    });
    const withCull = withLot(state, cull);
    const cashBefore = withCull.finance.cashCents;
    const refused = processHarvestLot(
      withCull,
      'FL-CULL',
      lineId,
      withCull.clock,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new TypeError('cull bunch was graded');
    expect(refused.code).toBe('UNSOUND_LOT');
    expect(withCull.extendedSystems?.postharvest?.processedKg).toBeUndefined();
    expect(withCull.finance.cashCents).toBe(cashBefore);

    const good = flowerLot('FL-GOOD', 10);
    const goodState = withLot(state, good);
    const graded = processHarvestLot(
      goodState,
      'FL-GOOD',
      lineId,
      goodState.clock,
    );
    expect(graded.ok).toBe(true);
    if (!graded.ok) throw new TypeError('sound bunch refused');
    expect(graded.lotId).toContain('-GRADED');
  });

  test('FG-03 the published bench premium clears labour plus energy per bunch', () => {
    const margin = flowerGradingMarginPerBunch();
    const profile = POSTHARVEST_LINES.flower_grading;
    const kg = 0.8 * 0.45359237;
    expect(margin.netCentsPerBunch).toBeGreaterThan(0);
    expect((profile.valuePremiumPct / 100) * 650).toBeGreaterThan(
      (profile.labourMinutesPerKg * 30 + profile.energyCentsPerKg) * kg,
    );
  });

  test('FG-04 a cooler held graded lot outlives an ambient one and keeps one clock', () => {
    const base = flowerBench(coolerState(richState()));
    const coolerLot = coolFlowerLot(base.state, 'FL-COOL', 10);
    const cooled = withLot(base.state, coolerLot);
    const gradedCool = processHarvestLot(
      cooled,
      'FL-COOL',
      base.lineId,
      cooled.clock,
    );
    if (!gradedCool.ok) throw new TypeError('cooler grading failed');
    const coolGraded = gradedCool.state.inventory.find(
      (candidate) => candidate.id === gradedCool.lotId,
    ) as { gradedShelfLifeDays?: number } | undefined;

    const ambientLot = flowerLot('FL-AMBIENT', 10, {
      storageQuality: {
        handlingClass: 'ornamental',
        holdingMode: 'no_cooler',
        flowerQuality: flowerQuality(),
      },
    });
    const ambient = withLot(base.state, ambientLot);
    const gradedAmbient = processHarvestLot(
      ambient,
      'FL-AMBIENT',
      base.lineId,
      ambient.clock,
    );
    if (!gradedAmbient.ok) throw new TypeError('ambient grading failed');
    const ambientGraded = gradedAmbient.state.inventory.find(
      (candidate) => candidate.id === gradedAmbient.lotId,
    ) as { gradedShelfLifeDays?: number } | undefined;
    expect(coolGraded?.gradedShelfLifeDays ?? 0).toBeGreaterThan(
      ambientGraded?.gradedShelfLifeDays ?? 0,
    );

    const after = advanceStoredCropQuality(
      gradedCool.state.inventory,
      gradedCool.state.clock,
      gradedCool.state.structures,
      gradedCool.state,
    );
    const stillThere = after.find(
      (candidate) => candidate.id === gradedCool.lotId,
    );
    expect(stillThere).toBeDefined();
  });

  test('FG-05 a raw bunch is refused at florist_direct until it is graded', () => {
    const base = flowerBench(coolerState(richState()));
    const rawState = withLot(
      base.state,
      coolFlowerLot(base.state, 'FL-RAW', 10),
    );
    const refused = invokeTool('sell_direct', rawState, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 2,
      lotId: 'FL-RAW',
    });
    expect(refused.code).toBe('UNACCEPTED_GRADE');
    const refusedData = refused.data as {
      gradingRequired?: boolean;
      enablingTool?: string;
    };
    expect(refusedData.gradingRequired).toBe(true);
    expect(refusedData.enablingTool).toBe('process_harvest_lot');
    expect(refused.state).toBe(rawState);

    const graded = processHarvestLot(
      rawState,
      'FL-RAW',
      base.lineId,
      rawState.clock,
    );
    if (!graded.ok) throw new TypeError('raw grading failed');
    const sold = invokeTool('sell_direct', graded.state, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 2,
      lotId: graded.lotId,
    });
    expect(sold.code).toBe('OK');
  });

  test('FG-06 a retried grading call with the same key returns the same graded lot', () => {
    const { state, lineId } = flowerBench(richState());
    const raw = flowerLot('FL-IDEM', 900);
    const withRaw = withLot(state, raw);
    const first = processHarvestLot(
      withRaw,
      'FL-IDEM',
      lineId,
      withRaw.clock,
      'grade-key-1',
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('first grade failed');
    const cashAfter = first.state.finance.cashCents;
    const gradedCount = first.state.inventory.filter((lot) =>
      lot.id.includes('-GRADED'),
    ).length;
    const replay = processHarvestLot(
      first.state,
      'FL-IDEM',
      lineId,
      first.state.clock,
      'grade-key-1',
    );
    expect(replay.ok).toBe(true);
    if (!replay.ok) throw new TypeError('replay refused');
    expect(replay.lotId).toBe(first.lotId);
    expect(replay.state.finance.cashCents).toBe(cashAfter);
    expect(
      replay.state.inventory.filter((lot) => lot.id.includes('-GRADED')).length,
    ).toBe(gradedCount);
    const otherKey = processHarvestLot(
      first.state,
      'FL-IDEM',
      lineId,
      { ...first.state.clock, day: first.state.clock.day + 1 },
      'grade-key-2',
    );
    expect(otherKey.ok).toBe(true);
    if (otherKey.ok) {
      expect(otherKey.lotId).not.toBe(first.lotId);
    }
  });

  test('FG-07 packing charges per bunch and extends the graded shelf life', () => {
    const { state, lineId } = flowerBench(richState());
    const plain = withLot(state, flowerLot('FL-PLAIN', 10));
    const packed = withLot(state, flowerLot('FL-PACKED', 10));
    const plainGraded = processHarvestLot(
      plain,
      'FL-PLAIN',
      lineId,
      plain.clock,
    );
    const packedGraded = processHarvestLot(
      packed,
      'FL-PACKED',
      lineId,
      packed.clock,
      undefined,
      true,
    );
    if (!plainGraded.ok || !packedGraded.ok) {
      throw new TypeError('grading failed');
    }
    const packingCost = packedGraded.costCents - plainGraded.costCents;
    expect(packingCost).toBeGreaterThan(0);
    expect(packingCost).toBe(
      10 * POSTHARVEST_LINES.flower_grading.packagingCentsPerBunch,
    );
    const packedLot = packedGraded.state.inventory.find(
      (candidate) => candidate.id === packedGraded.lotId,
    ) as { gradedShelfLifeDays?: number; packed?: boolean } | undefined;
    const plainLot = plainGraded.state.inventory.find(
      (candidate) => candidate.id === plainGraded.lotId,
    ) as { gradedShelfLifeDays?: number } | undefined;
    expect(packedLot?.packed).toBe(true);
    expect(packedLot?.gradedShelfLifeDays).toBe(
      (plainLot?.gradedShelfLifeDays ?? 0) +
        POSTHARVEST_LINES.flower_grading.packedShelfLifeBonusDays,
    );
  });

  test('FG-08 observation publishes flower grade counts and the next enabling tool', () => {
    const { state, lineId } = flowerBench(richState());
    const withRaw = withLot(state, flowerLot('FL-OBS', 10));
    const graded = processHarvestLot(withRaw, 'FL-OBS', lineId, withRaw.clock);
    if (!graded.ok) throw new TypeError('grading failed');
    const observation = buildObservation(graded.state) as {
      postharvest?: {
        flowerGradeCounts?: Record<string, number>;
        flowerNextEnablingTool?: string;
      };
    };
    expect(observation.postharvest?.flowerGradeCounts?.['florist_a']).toBe(10);
    expect(observation.postharvest?.flowerNextEnablingTool).toBe('sell_direct');

    const rawOnly = withLot(state, flowerLot('FL-UNGRADED', 10));
    const rawObservation = buildObservation(rawOnly) as {
      postharvest?: {
        flowerUngradedBunches?: number;
        flowerNextEnablingTool?: string;
      };
    };
    expect(rawObservation.postharvest?.flowerUngradedBunches).toBe(10);
    expect(rawObservation.postharvest?.flowerNextEnablingTool).toBe(
      'process_harvest_lot',
    );
  });

  test('FG-09 a graded flower lot carries its cut date and stem quality', () => {
    const { state, lineId } = flowerBench(richState());
    const lot = flowerLot('FL-PROV', 10, {
      storageQuality: {
        handlingClass: 'ornamental',
        holdingMode: 'no_cooler',
        storedYearIndex: state.clock.yearIndex,
        storedDay: state.clock.day,
        flowerQuality: flowerQuality(),
      },
    });
    const withRaw = withLot(state, lot);
    const graded = processHarvestLot(withRaw, 'FL-PROV', lineId, withRaw.clock);
    if (!graded.ok) throw new TypeError('grading failed');
    const out = graded.state.inventory.find(
      (candidate) => candidate.id === graded.lotId,
    ) as
      | {
          sourceCutAtYearIndex?: number;
          sourceCutAtDay?: number;
          sourceStemQuality?: { grade?: string; turgorPct?: number };
        }
      | undefined;
    expect(out?.sourceCutAtYearIndex).toBe(state.clock.yearIndex);
    expect(out?.sourceCutAtDay).toBe(state.clock.day);
    expect(out?.sourceStemQuality?.grade).toBe('florist_a');
    expect(out?.sourceStemQuality?.turgorPct).toBe(92);
  });

  test('FG-10 the bench grade comes from persisted quality, not a static label', () => {
    expect(POSTHARVEST_LINES.flower_grading.gradeFromPersistedQuality).toBe(
      true,
    );
    const { state, lineId } = flowerBench(richState());
    const lot = flowerLot('FL-C', 10, {
      grade: 'florist_c',
      storageQuality: {
        handlingClass: 'ornamental',
        holdingMode: 'no_cooler',
        flowerQuality: {
          ...flowerQuality('florist_c'),
          turgorPct: 50,
          damagePct: 30,
          remainingVaseLifeDays: 1,
        },
      },
    });
    const withRaw = withLot(state, lot);
    const graded = processHarvestLot(withRaw, 'FL-C', lineId, withRaw.clock);
    if (!graded.ok) throw new TypeError('grading failed');
    const out = graded.state.inventory.find(
      (candidate) => candidate.id === graded.lotId,
    );
    expect(out?.grade).toBe('florist_c');
  });
});
