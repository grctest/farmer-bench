/**
 * Entity-readiness regressions for the curing processing line:
 * catalog-reachable meat input aliases, source-grade finished pricing at both
 * outlets, unrelated-herd withdrawal isolation, known refusal result codes,
 * expired-lot recovery hints, sell_product lot selection, batch idempotency,
 * next-tool hints and sold-batch visibility, boundary validation and the
 * post-harvest product gate.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { valueAddedAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  PROCESSING_LINES,
  processValueAddedBatch,
  rawInputProductId,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { valueAddedToolEntries } from '../../../src/farmbench/tools/registry/value-added-processing.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();

const CURING_PROFILE = {
  capitalCents: 6_800_000,
  capacityKgPerDay: 90,
  yieldRatio: 0.72,
  shelfLifeDays: 90,
  salePriceCentsPerKg: 3_000,
};

async function curingSession(
  seed: string,
  lots: readonly FarmState['inventory'][number][] = [],
): Promise<{ session: ToolSession; lineId: string }> {
  const session = createSession(await createRun({ seed }));
  const state = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...state,
      inventory: [...state.inventory, ...lots],
    },
  };
  const built = await invokeTool(session, 'build_processing_line', {
    kind: 'curing',
  });
  if (built.code !== 'OK') {
    throw new TypeError(`curing build failed: ${built.code}`);
  }
  return { session, lineId: (built.data as { id: string }).id };
}

function meatLot(
  id: string,
  productId: string,
  quantity: number,
  extra: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId,
    quantity,
    unit: 'kg',
    valueCents: Math.max(1, Math.round(quantity * 300)),
    ...extra,
  } as FarmState['inventory'][number];
}

function toolEntry(
  entries: readonly { tool: { name: string; invoke: Function } }[],
  name: string,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new TypeError(`missing tool entry ${name}`);
  return entry.tool;
}

function treatedHerd(id: string, speciesId: string): HerdState {
  return {
    id,
    speciesId,
    head: 5,
    valueCents: 500_000,
    feedReserveKg: 100,
    feedReserveValueCents: 1_000,
    waterReserveL: 100,
    healthPct: 100,
    productUnits: 100,
    manureKg: 0,
    housing: 'confined',
    treatments: [
      {
        id: `T-${id}`,
        groupId: id,
        product: 'antibiotic',
        startedTick: 0,
        withdrawalTicks: 500,
      },
    ],
  } as HerdState;
}

describe('curing line entity readiness', () => {
  test('F-01 every published curing alias is a catalog lb meat product that processes', async () => {
    const aliases = PROCESSING_LINES.curing.inputAliases as readonly string[];
    for (const alias of aliases) {
      const product = catalog.products.products.find(
        (candidate) => candidate.id === alias,
      );
      expect(product).toBeDefined();
      expect(product?.base_price.unit).toBe('lb');
      expect(rawInputProductId(alias)).toBe('meat');
    }
    // Phantom and head-priced ids are no longer advertised or accepted.
    expect(aliases).not.toContain('meat');
    expect(aliases).not.toContain('beef');
    expect(aliases).not.toContain('broiler');
    expect(aliases).not.toContain('beef-calf');
    expect(aliases).not.toContain('cull-cow');
    expect(aliases).not.toContain('spent-hens');
    expect(rawInputProductId('beef-calf')).toBeUndefined();
    expect(rawInputProductId('spent-hens')).toBeUndefined();

    const { session, lineId } = await curingSession(
      'curing-aliases',
      aliases.map((alias, index) => meatLot(`L-ALIAS-${index}`, alias, 10)),
    );
    for (let index = 0; index < aliases.length; index += 1) {
      const processed = await invokeTool(session, 'process_value_added_batch', {
        lineId,
        lotId: `L-ALIAS-${index}`,
      });
      expect(processed.code).toBe('OK');
    }

    // A head-priced meat lot cannot be booked into the curing line.
    const { session: negative, lineId: negativeLine } = await curingSession(
      'curing-aliases-negative',
      [meatLot('L-HENS', 'spent-hens', 10)],
    );
    const refused = await invokeTool(negative, 'process_value_added_batch', {
      lineId: negativeLine,
      lotId: 'L-HENS',
    });
    expect(refused.code).toBe('UNKNOWN_PRODUCT');
  });

  test('F-02 a downgraded source grade prices below 3,000c/kg at both outlets', async () => {
    const { session, lineId } = await curingSession('curing-grade-price', [
      meatLot('L-SAMPLE', 'pork', 50, { grade: 'sample' }),
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-SAMPLE',
    });
    expect(processed.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.productId === 'processed_curing',
    );
    if (lot === undefined) throw new TypeError('finished lot missing');
    expect(lot.grade).toBe('cured');
    // The raw sample grade travels as a persisted price multiplier.
    expect(
      (lot as { netPriceMultiplier?: number }).netPriceMultiplier,
    ).toBeCloseTo(0.85, 5);

    const direct = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_curing',
      quantity: 5,
      lotId: lot.id,
    });
    const product = await invokeTool(session, 'sell_product', {
      product: 'processed_curing',
      quantity: 5,
      lotId: lot.id,
    });
    expect(direct.code).toBe('OK');
    expect(product.code).toBe('OK');
    const directPrice = (direct.data as { priceCentsPerUnit: number })
      .priceCentsPerUnit;
    const productPrice = (product.data as { priceCentsPerKg: number })
      .priceCentsPerKg;
    // The register quote is 3,000c/kg; a sample raw grade discounts it by
    // 15% to 2,550c/kg. The direct channel applies its own premium on top of
    // the discounted register price, so both outlets price below 3,000c/kg.
    expect(productPrice).toBe(2_550);
    expect(directPrice).toBeLessThan(3_000);
    expect(directPrice).toBeGreaterThanOrEqual(productPrice);

    // A conforming raw lot still realises the 3,000c/kg register price.
    const conforming = await curingSession('curing-grade-conforming', [
      meatLot('L-A', 'pork', 50),
    ]);
    const accepted = await invokeTool(
      conforming.session,
      'process_value_added_batch',
      { lineId: conforming.lineId, lotId: 'L-A' },
    );
    expect(accepted.code).toBe('OK');
    const conformingLot = conforming.session.run.state.inventory.find(
      (candidate) => candidate.productId === 'processed_curing',
    );
    if (conformingLot === undefined)
      throw new TypeError('finished lot missing');
    const conformingDirect = await invokeTool(
      conforming.session,
      'sell_direct',
      {
        channel: 'direct_local',
        crop: 'processed_curing',
        quantity: 5,
        lotId: conformingLot.id,
      },
    );
    expect(conformingDirect.code).toBe('OK');
    expect(
      (conformingDirect.data as { priceCentsPerUnit: number })
        .priceCentsPerUnit,
    ).toBeGreaterThan(directPrice);
    const conformingSale = await invokeTool(
      conforming.session,
      'sell_product',
      {
        product: 'processed_curing',
        quantity: 5,
        lotId: conformingLot.id,
      },
    );
    expect(conformingSale.code).toBe('OK');
    expect(
      (conformingSale.data as { priceCentsPerKg: number }).priceCentsPerKg,
    ).toBe(3_000);
  });

  test('F-03 a clean pork lot does not inherit an unrelated herd withdrawal', async () => {
    const base = buildStartingState(catalog);
    const withUnrelated: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 50_000_000 },
      livestock: [
        ...base.livestock,
        treatedHerd('H-DAIRY-TREATED', 'dairy_cow'),
      ],
    };
    const built = buildProcessingLine(withUnrelated, 'curing', base.clock);
    if (!built.ok) throw new TypeError('curing build failed');
    const lineId = built.data.id;
    const cleanState: FarmState = {
      ...built.state,
      inventory: [
        ...built.state.inventory,
        meatLot('L-PORK-CLEAN', 'pork', 10),
      ],
    };
    const processed = processValueAddedBatch(
      cleanState,
      lineId,
      'L-PORK-CLEAN',
      cleanState.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('pork batch failed');
    expect(
      processed.state.extendedSystems?.valueAdded?.batches[0]
        ?.sourceWithdrawalUntilTick,
    ).toBeUndefined();

    // A treated swine herd still blocks the pork lot at intake.
    const withSwine: FarmState = {
      ...built.state,
      livestock: [
        ...built.state.livestock,
        treatedHerd('H-SWINE-TREATED', 'swine'),
      ],
      inventory: [
        ...built.state.inventory,
        meatLot('L-PORK-TREATED', 'pork', 10),
      ],
    };
    const blocked = processValueAddedBatch(
      withSwine,
      lineId,
      'L-PORK-TREATED',
      withSwine.clock,
    );
    expect(blocked).toMatchObject({ ok: false, code: 'WITHDRAWAL_BLOCKED' });
  });

  test('F-04 residue-hold and no-provenance refusals are registered domain codes', async () => {
    expect(isKnownToolCode('RESIDUE_HOLD_ACTIVE')).toBe(true);
    expect(isKnownToolCode('NO_PROVENANCE')).toBe(true);

    const { session, lineId } = await curingSession('curing-codes', [
      meatLot('L-ZERO', 'pork', 10, { valueCents: 0 }),
      meatLot('L-RESIDUE', 'pork', 10, {
        residueTestResult: {
          tested: true,
          passed: false,
          reason: 'RESIDUE',
          riskPct: 20,
          fineCents: 0,
        },
      }),
    ]);
    const held = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-RESIDUE',
    });
    expect(held.code).toBe('RESIDUE_HOLD_ACTIVE');
    const unprovenanced = await invokeTool(
      session,
      'process_value_added_batch',
      {
        lineId,
        lotId: 'L-ZERO',
      },
    );
    expect(unprovenanced.code).toBe('NO_PROVENANCE');
    expect(session.harnessErrors).toHaveLength(0);
    expect(
      session.run.state.extendedSystems?.valueAdded?.batches ?? [],
    ).toHaveLength(0);
  });

  test('F-05 expired curing lots name dispose_expired_finished_good at both outlets', async () => {
    const { session, lineId } = await curingSession('curing-expired', [
      meatLot('L-EXP', 'pork', 20),
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-EXP',
    });
    expect(processed.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.productId === 'processed_curing',
    );
    if (lot === undefined) throw new TypeError('finished lot missing');
    const state = session.run.state;
    const valueAdded = state.extendedSystems?.valueAdded;
    if (valueAdded === undefined) throw new TypeError('value-added missing');
    session.run = {
      ...session.run,
      state: {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          valueAdded: {
            ...valueAdded,
            batches: valueAdded.batches.map((batch) => ({
              ...batch,
              spoiled: true,
            })),
          },
        },
      },
    };
    const direct = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_curing',
      quantity: 5,
      lotId: lot.id,
    });
    expect(direct.code).toBe('EXPIRED_PRODUCT');
    expect(direct.data).toMatchObject({
      enablingTool: 'dispose_expired_finished_good',
    });
    const product = await invokeTool(session, 'sell_product', {
      product: 'processed_curing',
      quantity: 5,
      lotId: lot.id,
    });
    expect(product.code).toBe('EXPIRED_PRODUCT');
    expect(product.data).toMatchObject({
      enablingTool: 'dispose_expired_finished_good',
    });
  });

  test('F-06 sell_product selects the requested curing lot and refuses unknown ids', async () => {
    const { session, lineId } = await curingSession('curing-select', [
      meatLot('L-SELECT', 'pork', 60),
    ]);
    const first = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-SELECT',
      quantity: 20,
    });
    expect(first.code).toBe('OK');
    const firstLotId = (first.data as { outputLotId: string }).outputLotId;
    const second = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-SELECT',
      quantity: 20,
    });
    expect(second.code).toBe('OK');
    const secondLotId = (second.data as { outputLotId: string }).outputLotId;

    const before = session.run.state;
    const unknown = await invokeTool(session, 'sell_product', {
      product: 'processed_curing',
      quantity: 5,
      lotId: 'VAL-LOT-DOES-NOT-EXIST',
    });
    expect(unknown.code).toBe('NO_SUCH_LOT');
    expect(session.run.state.inventory).toBe(before.inventory);

    const selected = await invokeTool(session, 'sell_product', {
      product: 'processed_curing',
      quantity: 5,
      lotId: secondLotId,
    });
    expect(selected.code).toBe('OK');
    expect((selected.data as { lotId: string }).lotId).toBe(secondLotId);
    const firstLot = session.run.state.inventory.find(
      (lot) => lot.id === firstLotId,
    );
    expect(firstLot?.quantity).toBeCloseTo(
      (first.data as { outputKg: number }).outputKg,
      5,
    );
  });

  test('F-07 the idempotency key prevents a replay from consuming more source', async () => {
    const { session, lineId } = await curingSession('curing-idem', [
      meatLot('L-IDEM', 'pork', 80),
    ]);
    const args = {
      lineId,
      lotId: 'L-IDEM',
      idempotencyKey: 'curing-key-1',
      quantity: 20,
    };
    const first = await invokeTool(session, 'process_value_added_batch', args);
    expect(first.code).toBe('OK');
    const batchesAfterFirst =
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0;
    const postingsAfterFirst = session.run.state.ledger.postings.length;
    const replay = await invokeTool(session, 'process_value_added_batch', args);
    expect(replay.code).toBe('OK');
    expect((replay.data as { id: string }).id).toBe(
      (first.data as { id: string }).id,
    );
    expect(
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0,
    ).toBe(batchesAfterFirst);
    expect(session.run.state.ledger.postings).toHaveLength(postingsAfterFirst);

    const second = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-IDEM',
      idempotencyKey: 'curing-key-2',
      quantity: 20,
    });
    expect(second.code).toBe('OK');
    expect((second.data as { id: string }).id).not.toBe(
      (first.data as { id: string }).id,
    );
  });

  test('F-08 healthy curing state publishes next tools and sold batches drop out', async () => {
    const { session, lineId } = await curingSession('curing-hints', [
      meatLot('L-HINT', 'pork', 20),
    ]);
    const statusTool = toolEntry(
      valueAddedToolEntries,
      'get_value_added_status',
    );
    const before = statusTool.invoke(session.run.state, {}, { catalog }) as {
      data: { lines: { id: string; enablingTool?: string }[] };
    };
    expect(
      before.data.lines.find((entry) => entry.id === lineId)?.enablingTool,
    ).toBe('process_value_added_batch');

    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-HINT',
    });
    expect(processed.code).toBe('OK');
    const outputLotId = (processed.data as { outputLotId: string }).outputLotId;
    const after = statusTool.invoke(session.run.state, {}, { catalog }) as {
      data: { finishedLots: { id: string; enablingTool?: string }[] };
    };
    expect(
      after.data.finishedLots.find((entry) => entry.id === outputLotId)
        ?.enablingTool,
    ).toBe('sell_product');

    const outputLot = session.run.state.inventory.find(
      (lot) => lot.id === outputLotId,
    );
    if (outputLot === undefined) throw new TypeError('finished lot missing');
    const sold = await invokeTool(session, 'sell_product', {
      product: 'processed_curing',
      quantity: outputLot.quantity,
      lotId: outputLotId,
    });
    expect(sold.code).toBe('OK');

    const status = statusTool.invoke(session.run.state, {}, { catalog }) as {
      data: { batches: unknown[] };
    };
    expect(status.data.batches).toHaveLength(0);
    const observation = buildObservation(session.run.state) as {
      valueAdded?: { batchCount: number; batches: unknown[] };
    };
    expect(observation.valueAdded?.batchCount).toBe(0);
    expect(
      valueAddedAlerts(session.run.state).some((alert) =>
        alert.id.startsWith('value_added:pending_expiry'),
      ),
    ).toBe(false);

    const empty = await curingSession('curing-hints-empty');
    const none = statusTool.invoke(
      empty.session.run.state,
      {},
      { catalog },
    ) as {
      data: { lines: { id: string; enablingTool?: string }[] };
    };
    expect(
      none.data.lines.find((entry) => entry.id === empty.lineId)?.enablingTool,
    ).toBeUndefined();
  });

  test('F-09 boundary validation enforces required args and caps an explicit quantity', async () => {
    const { session, lineId } = await curingSession('curing-boundary', [
      meatLot('L-CAP', 'pork', 80),
    ]);
    const emptyBuild = await invokeTool(session, 'build_processing_line', {});
    expect(emptyBuild.code).toBe('VALIDATION_ERROR');
    const emptyProcess = await invokeTool(
      session,
      'process_value_added_batch',
      {},
    );
    expect(emptyProcess.code).toBe('VALIDATION_ERROR');

    const capped = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-CAP',
      quantity: 20,
      grade: 'A',
      priceCentsPerKg: 1,
    });
    expect(capped.code).toBe('OK');
    expect(capped.data).toMatchObject({ processedKg: 20 });
    expect((capped.data as { ignoredArgs: string[] }).ignoredArgs).toContain(
      'grade',
    );
    expect((capped.data as { outputKg: number }).outputKg).toBeCloseTo(14.4, 2);
  });

  test('F-10 post-harvest lines refuse a raw pork lot', () => {
    const base = buildStartingState(catalog);
    const funded: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 50_000_000 },
    };
    const built = buildPostharvestLine(funded, 'wash_pack', funded.clock);
    if (!built.ok) throw new TypeError('post-harvest build failed');
    const lineId = built.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId === undefined) throw new TypeError('missing post-harvest line');
    const porkLot = meatLot('L-WASH-PORK', 'pork', 10);
    const withLot: FarmState = {
      ...built.state,
      inventory: [...built.state.inventory, porkLot],
    };
    const refused = processHarvestLot(
      withLot,
      porkLot.id,
      lineId,
      withLot.clock,
    );
    expect(refused).toMatchObject({ ok: false, code: 'UNKNOWN_PRODUCT' });
    expect(
      refused.state === undefined ||
        refused.state.inventory.some((lot) => lot.id === porkLot.id),
    ).toBe(true);
  });

  test('curing profile constants remain the published values', () => {
    const profile = PROCESSING_LINES.curing;
    expect(profile.capitalCents).toBe(CURING_PROFILE.capitalCents);
    expect(profile.capacityKgPerDay).toBe(CURING_PROFILE.capacityKgPerDay);
    expect(profile.yieldRatio).toBe(CURING_PROFILE.yieldRatio);
    expect(profile.shelfLifeDays).toBe(CURING_PROFILE.shelfLifeDays);
    expect(profile.salePriceCentsPerKg).toBe(
      CURING_PROFILE.salePriceCentsPerKg,
    );
  });
});
