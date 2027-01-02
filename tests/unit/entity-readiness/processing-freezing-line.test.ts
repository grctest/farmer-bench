/**
 * Entity-readiness regressions for the freezing processing line:
 * line-id high-water preservation, finished-good outlet grade parity,
 * structure-condition gate, stale deadline mirrors, lot selection,
 * expiry-day disposal and the sibling contribution-margin calibration band.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertValueAddedState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceProcessingNight,
  buildProcessingLine,
  decommissionProcessingLine,
  effectiveShelfLifeDays,
  PROCESSING_LINES,
  VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { valueAddedToolEntries } from '../../../src/farmbench/tools/registry/value-added-processing.ts';

const catalog = await loadCatalogBundle();

async function freezingSession(
  seed: string,
  lots: readonly FarmState['inventory'][number][] = [],
): Promise<{ session: ToolSession; lineId: string }> {
  const session = createSession(await createRun({ seed }));
  const state = session.run.state;
  const ledger = postLedgerEntry(state.ledger, state.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: 50_000_000 },
    { accountId: 'owner_equity', direction: 'credit', amountCents: 50_000_000 },
  ]);
  session.run = {
    ...session.run,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      inventory: [...state.inventory, ...lots],
    },
  };
  const built = await invokeTool(session, 'build_processing_line', {
    kind: 'freezing',
  });
  if (built.code !== 'OK') {
    throw new TypeError(`freezing build failed: ${built.code}`);
  }
  return { session, lineId: (built.data as { id: string }).id };
}

function produceLot(
  id: string,
  quantity: number,
  extra: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'potato',
    quantity,
    unit: 'kg',
    valueCents: Math.max(1, Math.round(quantity * 200)),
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

describe('freezing line entity readiness', () => {
  test('FRZ-01 lineHighWater survives a batch and a rebuild after decommission', async () => {
    const { session, lineId } = await freezingSession('freezing-highwater', [
      produceLot('L-HW', 500),
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-HW',
    });
    expect(processed.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.valueAdded?.lineHighWater,
    ).toBeGreaterThanOrEqual(1);

    const outputLotId = (processed.data as { outputLotId: string }).outputLotId;
    const outputLot = session.run.state.inventory.find(
      (candidate) => candidate.id === outputLotId,
    );
    if (outputLot === undefined) throw new TypeError('output lot missing');
    const sold = await invokeTool(session, 'sell_product', {
      product: 'processed_freezing',
      quantity: outputLot.quantity,
      lotId: outputLotId,
    });
    expect(sold.code).toBe('OK');

    const decommissioned = decommissionProcessingLine(
      session.run.state,
      lineId,
    );
    expect(decommissioned.ok).toBe(true);
    if (!decommissioned.ok) throw new TypeError('decommission failed');

    const rebuilt = buildProcessingLine(
      decommissioned.state,
      'freezing',
      decommissioned.state.clock,
    );
    expect(rebuilt.ok).toBe(true);
    if (!rebuilt.ok) throw new TypeError('rebuild failed');
    expect(rebuilt.data.id).not.toBe(lineId);
    expect(rebuilt.data.id.endsWith('-2')).toBe(true);
  });

  test('FRZ-01 negative: a high-water below a live line suffix fails the invariant', () => {
    const base = buildStartingState(catalog);
    const funded: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const built = buildProcessingLine(funded, 'freezing', funded.clock);
    if (!built.ok) throw new TypeError('freezing build failed');
    const broken: FarmState = {
      ...built.state,
      extendedSystems: {
        ...built.state.extendedSystems,
        valueAdded: {
          lines: built.state.extendedSystems?.valueAdded?.lines ?? [],
          batches: [],
          lineHighWater: 0,
        },
      },
    };
    expect(() => assertValueAddedState(broken)).toThrow(
      /high-water mark is behind live line ids/,
    );
  });

  test('FRZ-02 non-flower finished-good grade stays grade-blind at both outlets and quality parity holds', async () => {
    const { session, lineId } = await freezingSession('freezing-parity', [
      produceLot('L-PARITY', 100),
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-PARITY',
    });
    expect(processed.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.productId === 'processed_freezing',
    );
    if (lot === undefined) throw new TypeError('finished lot missing');

    // Conforming profile grade prices at the 1,500c/kg register.
    const conformingDirect = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_freezing',
      quantity: 1,
      lotId: lot.id,
    });
    expect(conformingDirect.code).toBe('OK');
    const conformingDirectPrice = (
      conformingDirect.data as { priceCentsPerUnit: number }
    ).priceCentsPerUnit;
    const conformingProduct = await invokeTool(session, 'sell_product', {
      product: 'processed_freezing',
      quantity: 1,
      lotId: lot.id,
    });
    expect(conformingProduct.code).toBe('OK');
    expect(
      (conformingProduct.data as { priceCentsPerKg: number }).priceCentsPerKg,
    ).toBe(1500);

    // A caller-visible downgraded label does not reprice a non-flower finished
    // good at either outlet: the register and netPriceMultiplier are the
    // shared authority, so there is no haircut mismatch between them.
    const relabeled = {
      ...session.run.state,
      inventory: session.run.state.inventory.map((candidate) =>
        candidate.id === lot.id
          ? { ...candidate, grade: 'chilled', quantity: 20 }
          : candidate,
      ),
    };
    session.run = { ...session.run, state: relabeled };
    const directRelabeled = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_freezing',
      quantity: 1,
      lotId: lot.id,
    });
    expect(directRelabeled.code).toBe('OK');
    const productRelabeled = await invokeTool(session, 'sell_product', {
      product: 'processed_freezing',
      quantity: 1,
      lotId: lot.id,
    });
    expect(productRelabeled.code).toBe('OK');
    expect(
      (directRelabeled.data as { priceCentsPerUnit: number }).priceCentsPerUnit,
    ).toBeGreaterThanOrEqual(conformingDirectPrice - 5);
    expect(
      (productRelabeled.data as { priceCentsPerKg: number }).priceCentsPerKg,
    ).toBe(1500);

    // Both outlets apply the persisted source-quality multiplier equally.
    const downgraded = {
      ...session.run.state,
      inventory: session.run.state.inventory.map((candidate) =>
        candidate.id === lot.id
          ? { ...candidate, netPriceMultiplier: 0.8, quantity: 20 }
          : candidate,
      ),
    };
    session.run = { ...session.run, state: downgraded };
    const directDowngraded = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_freezing',
      quantity: 1,
      lotId: lot.id,
    });
    expect(directDowngraded.code).toBe('OK');
    const productDowngraded = await invokeTool(session, 'sell_product', {
      product: 'processed_freezing',
      quantity: 1,
      lotId: lot.id,
    });
    expect(productDowngraded.code).toBe('OK');
    expect(
      (productDowngraded.data as { priceCentsPerKg: number }).priceCentsPerKg,
    ).toBe(1200);
    expect(
      (directDowngraded.data as { priceCentsPerUnit: number })
        .priceCentsPerUnit,
    ).toBeLessThan(Math.round(conformingDirectPrice * 0.9));
  });

  test('FRZ-05 a failed structure refuses production and repair restores it', async () => {
    const { session, lineId } = await freezingSession('freezing-structure', [
      produceLot('L-STRUCT', 100),
    ]);
    const failedState = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...failedState,
        structures: failedState.structures.map((structure) =>
          structure.id === lineId ? { ...structure, condition: 0 } : structure,
        ),
      },
    };
    const refused = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-STRUCT',
    });
    expect(refused.code).toBe('STRUCTURE_FAILED');
    expect(refused.data).toMatchObject({ enablingTool: 'repair_structure' });
    expect(
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0,
    ).toBe(0);

    const repairedState = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...repairedState,
        structures: repairedState.structures.map((structure) =>
          structure.id === lineId
            ? { ...structure, condition: 100 }
            : structure,
        ),
      },
    };
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-STRUCT',
    });
    expect(processed.code).toBe('OK');
  });

  test('FRZ-06 a sold finished lot drops its deadline row from the next observation', async () => {
    const { session, lineId } = await freezingSession('freezing-deadline', [
      produceLot('L-DEADLINE', 100),
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-DEADLINE',
    });
    expect(processed.code).toBe('OK');
    const outputLotId = (processed.data as { outputLotId: string }).outputLotId;
    const state = session.run.state;
    const nearExpiryDay = state.clock.day + 178;
    const nearExpiryClock = clockAtTick((nearExpiryDay - 1) * 4);
    const withDeadline = advanceProcessingNight(
      { ...state, clock: nearExpiryClock },
      nearExpiryClock,
    );
    expect(
      withDeadline.scheduled.some((item) =>
        item.kind.startsWith('value_added_'),
      ),
    ).toBe(true);
    const before = buildObservation(withDeadline) as {
      deadlines: { id: string }[];
    };
    expect(
      before.deadlines.some((deadline) =>
        deadline.id.startsWith('scheduled:NOTICE-VALUE-ADDED-'),
      ),
    ).toBe(true);

    const sold = await invokeTool(session, 'sell_product', {
      product: 'processed_freezing',
      quantity: 1,
      lotId: outputLotId,
    });
    expect(sold.code).toBe('OK');
    const afterSale = buildObservation(session.run.state) as {
      deadlines: { id: string }[];
    };
    expect(
      afterSale.deadlines.some((deadline) =>
        deadline.id.startsWith('scheduled:NOTICE-VALUE-ADDED-'),
      ),
    ).toBe(false);
  });

  test('FRZ-07 expiry-day disposal agrees with the status readout', async () => {
    const { session, lineId } = await freezingSession('freezing-expiry', [
      produceLot('L-EXP', 100),
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-EXP',
    });
    expect(processed.code).toBe('OK');
    const outputLotId = (processed.data as { outputLotId: string }).outputLotId;
    const state = session.run.state;
    const batch = state.extendedSystems?.valueAdded?.batches.find(
      (entry) => entry.outputLotId === outputLotId,
    );
    if (batch === undefined) throw new TypeError('batch missing');
    const clockAt = (offset: number) =>
      clockAtTick((batch.producedDay + offset - 1) * 4);
    const expiryClock = clockAt(effectiveShelfLifeDays(state, batch));
    session.run = {
      ...session.run,
      state: {
        ...state,
        clock: clockAt(effectiveShelfLifeDays(state, batch) - 1),
      },
    };
    const early = await invokeTool(session, 'dispose_expired_finished_good', {
      lotId: outputLotId,
    });
    expect(early.code).toBe('PRECONDITION_FAILED');

    session.run = { ...session.run, state: { ...state, clock: expiryClock } };
    const statusTool = toolEntry(
      valueAddedToolEntries,
      'get_value_added_status',
    );
    const status = statusTool.invoke(session.run.state, {}, { catalog }) as {
      data: { finishedLots: { spoiled?: boolean; enablingTool?: string }[] };
    };
    expect(status.data.finishedLots[0]?.spoiled).toBe(true);
    expect(status.data.finishedLots[0]?.enablingTool).toBe(
      'dispose_expired_finished_good',
    );
    const disposed = await invokeTool(
      session,
      'dispose_expired_finished_good',
      { lotId: outputLotId },
    );
    expect(disposed.code).toBe('OK');
  });

  test('FRZ-03 the idempotency key replays one batch and refuses a conflict', async () => {
    const { session, lineId } = await freezingSession('freezing-idem', [
      produceLot('L-IDEM', 500),
    ]);
    const args = {
      lineId,
      lotId: 'L-IDEM',
      idempotencyKey: 'freeze-key-1',
      quantity: 100,
    };
    const first = await invokeTool(session, 'process_value_added_batch', args);
    expect(first.code).toBe('OK');
    expect((first.data as { processedKg: number }).processedKg).toBe(100);
    expect(
      (first.data as { ignoredArgs: string[] }).ignoredArgs ?? [],
    ).toHaveLength(0);
    const batchesAfterFirst =
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0;
    const ledgerAfterFirst = session.run.state.ledger.postings.length;
    const cashAfterFirst = session.run.state.finance.cashCents;
    const replay = await invokeTool(session, 'process_value_added_batch', args);
    expect(replay.code).toBe('OK');
    expect((replay.data as { id: string }).id).toBe(
      (first.data as { id: string }).id,
    );
    expect(
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0,
    ).toBe(batchesAfterFirst);
    expect(session.run.state.ledger.postings).toHaveLength(ledgerAfterFirst);
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);

    const second = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-IDEM',
      idempotencyKey: 'freeze-key-2',
      quantity: 100,
    });
    expect(second.code).toBe('OK');
    expect((second.data as { id: string }).id).not.toBe(
      (first.data as { id: string }).id,
    );
    expect(
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0,
    ).toBe(batchesAfterFirst + 1);
  });

  test('FRZ-04/FRZ-08/FRZ-09 sell_product selects lots FIFO, validates ids and surfaces ignored args', async () => {
    const { session, lineId } = await freezingSession('freezing-select', [
      produceLot('L-SELECT', 500),
    ]);
    const first = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-SELECT',
      quantity: 100,
      grade: 'A',
      priceCentsPerKg: 1,
    });
    expect(first.code).toBe('OK');
    expect(first.data).toMatchObject({ processedKg: 100 });
    expect((first.data as { ignoredArgs: string[] }).ignoredArgs).toContain(
      'grade',
    );
    const firstLotId = (first.data as { outputLotId: string }).outputLotId;
    const second = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-SELECT',
      quantity: 100,
    });
    expect(second.code).toBe('OK');
    const secondLotId = (second.data as { outputLotId: string }).outputLotId;

    const unknown = await invokeTool(session, 'sell_product', {
      product: 'processed_freezing',
      quantity: 5,
      lotId: 'VAL-LOT-DOES-NOT-EXIST',
    });
    expect(unknown.code).toBe('NO_SUCH_LOT');

    // An unnamed call consumes the oldest saleable lot.
    const fifo = await invokeTool(session, 'sell_product', {
      product: 'processed_freezing',
      quantity: 5,
    });
    expect(fifo.code).toBe('OK');
    expect((fifo.data as { lotId: string }).lotId).toBe(firstLotId);

    // Naming the newer lot consumes only that lot.
    const named = await invokeTool(session, 'sell_product', {
      product: 'processed_freezing',
      quantity: 5,
      lotId: secondLotId,
    });
    expect(named.code).toBe('OK');
    expect((named.data as { lotId: string }).lotId).toBe(secondLotId);

    // A spoiled named lot refuses with the disposal recovery tool at both outlets.
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          valueAdded: {
            ...state.extendedSystems!.valueAdded!,
            batches: state.extendedSystems!.valueAdded!.batches.map((batch) =>
              batch.outputLotId === firstLotId
                ? { ...batch, spoiled: true }
                : batch,
            ),
          },
        },
      },
    };
    const direct = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_freezing',
      quantity: 5,
      lotId: firstLotId,
    });
    expect(direct.code).toBe('EXPIRED_PRODUCT');
    expect(direct.data).toMatchObject({
      enablingTool: 'dispose_expired_finished_good',
    });
    const product = await invokeTool(session, 'sell_product', {
      product: 'processed_freezing',
      quantity: 5,
      lotId: firstLotId,
    });
    expect(product.code).toBe('EXPIRED_PRODUCT');
    expect(product.data).toMatchObject({
      enablingTool: 'dispose_expired_finished_good',
    });
  });

  test('FRZ-13 every processing line keeps its contribution margin inside the published band', () => {
    for (const [kind, profile] of Object.entries(PROCESSING_LINES)) {
      const revenuePerInputKg =
        profile.yieldRatio * profile.salePriceCentsPerKg;
      const costPerInputKg =
        profile.labourMinutesPerKg * VALUE_ADDED_LABOUR_CENTS_PER_MINUTE +
        profile.energyCentsPerKg;
      const contribution = revenuePerInputKg - costPerInputKg;
      expect(contribution).toBeGreaterThan(0);
      const ratio = contribution / revenuePerInputKg;
      // Sibling band across the nine published lines (20.2%–94.3%):
      // freezing sits at 56.7%, inside the band rather than outside it.
      expect(ratio, `${kind} contribution ratio`).toBeGreaterThanOrEqual(0.15);
      expect(ratio, `${kind} contribution ratio`).toBeLessThanOrEqual(0.95);
    }
  });
});
