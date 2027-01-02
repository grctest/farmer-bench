/**
 * Entity-readiness regressions for the butter processing line:
 * idempotent batches, dairy raw-quality factor, batch cap vs shelf life,
 * output capacity readout, next-step enabling tools, post-harvest whitelist,
 * status id filters and the processing-line profit lever threshold.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  MAX_PROCESSING_BATCHES,
  MILK_GRADE_MULTIPLIERS,
  PROCESSING_LINES,
  processValueAddedBatch,
  VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
} from '../../../src/farmbench/engine/value-added-processing.ts';

import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';
import { specialtyMarketToolEntries } from '../../../src/farmbench/tools/registry/markets-specialty.ts';
import { valueAddedToolEntries } from '../../../src/farmbench/tools/registry/value-added-processing.ts';

const catalog = await loadCatalogBundle();

function fundedState(cashCents = 50_000_000): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents },
  };
}

function butterFixture(
  milkKg = 300,
  grade?: string,
  netPriceMultiplier?: number,
) {
  const base = fundedState();
  const built = buildProcessingLine(base, 'butter', base.clock);
  if (!built.ok) throw new TypeError('butter line build failed');
  const lotId = 'LOT-MILK-BUTTER';
  const milkLot = {
    id: lotId,
    productId: 'milk',
    quantity: milkKg,
    unit: 'kg',
    valueCents: Math.max(1, Math.round(milkKg * 100)),
    ...(grade === undefined ? {} : { grade }),
    ...(netPriceMultiplier === undefined ? {} : { netPriceMultiplier }),
  } as FarmState['inventory'][number];
  return {
    state: {
      ...built.state,
      inventory: [...built.state.inventory, milkLot],
    },
    lineId: built.data.id,
    lotId,
  };
}

function toolEntry(
  entries: readonly { tool: { name: string; invoke: Function } }[],
  name: string,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new TypeError(`missing tool entry ${name}`);
  return entry.tool;
}

describe('butter processing line entity readiness', () => {
  test('H-01 butter register clears variable cost with a margin', () => {
    const profile = PROCESSING_LINES.butter;
    const revenuePerInputKg = profile.yieldRatio * profile.salePriceCentsPerKg;
    const variableCostPerInputKg =
      profile.labourMinutesPerKg * VALUE_ADDED_LABOUR_CENTS_PER_MINUTE +
      profile.energyCentsPerKg;
    expect(profile.salePriceCentsPerKg).toBe(13_500);
    expect(revenuePerInputKg).toBeGreaterThan(variableCostPerInputKg);
  });

  test('M-01 a retried batch with the same idempotency key returns the first batch', () => {
    const { state, lineId, lotId } = butterFixture();
    const first = processValueAddedBatch(
      state,
      lineId,
      lotId,
      state.clock,
      false,
      3,
      'butter-batch-key',
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('first batch failed');
    const replay = processValueAddedBatch(
      first.state,
      lineId,
      lotId,
      state.clock,
      false,
      3,
      'butter-batch-key',
    );
    expect(replay.ok).toBe(true);
    if (!replay.ok) throw new TypeError('replay failed');
    expect(replay.data.id).toBe(first.data.id);
    expect(replay.state).toBe(first.state);
    expect(first.state.extendedSystems?.valueAdded?.batches).toHaveLength(1);
    const nextDay = { ...first.state.clock, day: first.state.clock.day + 1 };
    const other = processValueAddedBatch(
      first.state,
      lineId,
      lotId,
      nextDay,
      false,
      3,
      'butter-batch-key-2',
    );
    expect(other.ok).toBe(true);
    if (!other.ok) throw new TypeError('second batch failed');
    expect(other.data.id).not.toBe(first.data.id);
  });

  test('M-01 the tool handler forwards idempotencyKey and the schema exposes it', () => {
    const { state, lineId, lotId } = butterFixture();
    const tool = toolEntry(valueAddedToolEntries, 'process_value_added_batch');
    const args = { lineId, lotId, idempotencyKey: 'tool-key-1' };
    const first = tool.invoke(state, args) as {
      state: FarmState;
      code: string;
      data: { id?: string };
    };
    expect(first.code).toBe('OK');
    const replay = tool.invoke(first.state, args) as {
      state: FarmState;
      code: string;
      data: { id?: string };
    };
    expect(replay.code).toBe('OK');
    expect(replay.data.id).toBe(first.data.id);
    expect(replay.state).toBe(first.state);
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'process_value_added_batch',
    );
    const properties = (
      schema?.inputSchema as { properties?: Record<string, unknown> }
    )?.properties;
    expect(properties?.['idempotencyKey']).toBeDefined();
  });

  test('M-03 dairy quality uses the milk ladder and keeps the profile grade', () => {
    expect(MILK_GRADE_MULTIPLIERS.standard).toBe(0.9);
    const premium = butterFixture(100, 'premium');
    const standard = butterFixture(100, 'standard');
    const p = processValueAddedBatch(
      premium.state,
      premium.lineId,
      premium.lotId,
      premium.state.clock,
    );
    const s = processValueAddedBatch(
      standard.state,
      standard.lineId,
      standard.lotId,
      standard.state.clock,
    );
    expect(p.ok).toBe(true);
    expect(s.ok).toBe(true);
    if (!p.ok || !s.ok) throw new TypeError('batch failed');
    expect(p.data.sourceValueCents).toBe(10_000);
    expect(s.data.sourceValueCents).toBe(9_000);
    const finished = s.state.inventory.find((lot) =>
      lot.id.startsWith('VAL-LOT-'),
    );
    expect(finished?.grade).toBe('artisan');
    const discounted = butterFixture(100, 'premium', 0.5);
    const d = processValueAddedBatch(
      discounted.state,
      discounted.lineId,
      discounted.lotId,
      discounted.state.clock,
    );
    expect(d.ok).toBe(true);
    if (!d.ok) throw new TypeError('discounted batch failed');
    expect(d.data.sourceValueCents).toBe(5_000);
  });

  test('M-05 the batch cap covers the butter shelf-life window and still refuses a full record list', () => {
    expect(MAX_PROCESSING_BATCHES).toBeGreaterThanOrEqual(
      PROCESSING_LINES.butter.shelfLifeDays,
    );
    const { state, lineId, lotId } = butterFixture(10_000);
    let current = state;
    for (let day = 1; day <= 25; day += 1) {
      const processed = processValueAddedBatch(current, lineId, lotId, {
        ...state.clock,
        day,
      });
      expect(processed.ok).toBe(true);
      if (!processed.ok) throw new TypeError(`batch ${day} failed`);
      current = processed.state;
    }
    expect(current.extendedSystems?.valueAdded?.batches).toHaveLength(25);

    const batches = Array.from({ length: MAX_PROCESSING_BATCHES }, (_, i) => ({
      id: `VAL-BATCH-${i + 1}`,
      lineId,
      outputLotId: `VAL-LOT-${lineId}-0-1-${i + 1}`,
      sourceLotId: lotId,
      sourceProductId: 'milk',
      kind: 'butter' as const,
      producedYearIndex: 0,
      producedDay: 1,
      shelfLifeDays: 45,
      spoiled: false,
      processedKg: 1,
    }));
    const fullState: FarmState = {
      ...current,
      inventory: [
        ...current.inventory,
        ...batches.map((batch) => ({
          id: batch.outputLotId,
          productId: 'processed_butter',
          quantity: 1,
          unit: 'kg',
          valueCents: 100,
        })),
      ],
      extendedSystems: {
        ...current.extendedSystems,
        valueAdded: {
          lines: current.extendedSystems?.valueAdded?.lines ?? [],
          batches,
          batchSequence: MAX_PROCESSING_BATCHES,
        },
      },
    };
    const capped = processValueAddedBatch(fullState, lineId, lotId, {
      ...state.clock,
      day: 30,
    });
    expect(capped).toMatchObject({ ok: false, code: 'RECORD_CAP_EXCEEDED' });
  });

  test('L-01 output capacity is published alongside input capacity', () => {
    const { state, lineId } = butterFixture(0);
    const tool = toolEntry(valueAddedToolEntries, 'get_value_added_status');
    const status = tool.invoke(state, {}, { catalog }) as {
      code: string;
      data: {
        lines: {
          id: string;
          capacityKgPerDay: number;
          maxOutputKgPerDay: number;
          enablingTool?: string;
        }[];
      };
    };
    expect(status.code).toBe('OK');
    const line = status.data.lines.find((entry) => entry.id === lineId);
    expect(line?.capacityKgPerDay).toBe(180);
    expect(line?.maxOutputKgPerDay).toBeCloseTo(8.1, 6);
    expect(line?.enablingTool).toBeUndefined();
    const observation = buildObservation(state) as {
      valueAdded?: {
        lines: { id: string; maxOutputKgPerDay: number }[];
        lineCatalog: { kind: string; maxOutputKgPerDay: number }[];
      };
    };
    const butterLine = observation.valueAdded?.lines.find(
      (entry) => entry.id === lineId,
    );
    expect(butterLine?.maxOutputKgPerDay).toBeCloseTo(8.1, 6);
    const catalogRow = observation.valueAdded?.lineCatalog.find(
      (entry) => entry.kind === 'butter',
    );
    expect(catalogRow?.maxOutputKgPerDay).toBeCloseTo(8.1, 6);
  });

  test('L-02 status names process_value_added_batch and the sale tool', () => {
    const { state, lineId, lotId } = butterFixture(180);
    const statusTool = toolEntry(
      valueAddedToolEntries,
      'get_value_added_status',
    );
    const before = statusTool.invoke(state, {}, { catalog }) as {
      data: { lines: { id: string; enablingTool?: string }[] };
    };
    expect(
      before.data.lines.find((entry) => entry.id === lineId)?.enablingTool,
    ).toBe('process_value_added_batch');
    const processed = processValueAddedBatch(state, lineId, lotId, state.clock);
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('batch failed');
    const after = statusTool.invoke(processed.state, {}, { catalog }) as {
      data: { finishedLots: { enablingTool?: string }[] };
    };
    expect(after.data.finishedLots[0]?.enablingTool).toBe('sell_product');
  });

  test('L-03 post-harvest lines refuse a milk lot', () => {
    const base = fundedState();
    const built = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!built.ok) throw new TypeError('post-harvest build failed');
    const lineId = built.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId === undefined) throw new TypeError('missing line id');
    const milkLot = {
      id: 'LOT-WASH-MILK',
      productId: 'milk',
      quantity: 10,
      unit: 'kg',
      valueCents: 10_000,
    } as FarmState['inventory'][number];
    const withLot: FarmState = {
      ...built.state,
      inventory: [...built.state.inventory, milkLot],
    };
    const result = processHarvestLot(
      withLot,
      milkLot.id,
      lineId,
      withLot.clock,
    );
    expect(result).toMatchObject({ ok: false, code: 'UNKNOWN_PRODUCT' });
    expect(
      result.state === undefined ||
        result.state.inventory.some((lot) => lot.id === milkLot.id),
    ).toBe(true);
  });

  test('L-04 get_value_added_status filters lines and batches by id', () => {
    const { state, lineId, lotId } = butterFixture(600);
    const processed = processValueAddedBatch(state, lineId, lotId, state.clock);
    if (!processed.ok) throw new TypeError('batch failed');
    const batchId = processed.data.id;
    const statusTool = toolEntry(
      valueAddedToolEntries,
      'get_value_added_status',
    );
    const byBatch = statusTool.invoke(
      processed.state,
      { batchId },
      { catalog },
    ) as { data: { batches: { id: string }[] } };
    expect(byBatch.data.batches).toHaveLength(1);
    expect(byBatch.data.batches[0]?.id).toBe(batchId);
    const byLine = statusTool.invoke(
      processed.state,
      { lineId },
      { catalog },
    ) as { data: { lines: { id: string }[] } };
    expect(byLine.data.lines).toHaveLength(1);
    expect(byLine.data.lines[0]?.id).toBe(lineId);
  });

  test('L-06 the value-added lever requires enough cash for the cheapest line', () => {
    const base = fundedState(1_000);
    expect(
      visibleProfitOpportunities(base).some(
        (lever) => lever.id === 'value_added_line',
      ),
    ).toBe(false);
    const rich = fundedState(1_200_000);
    expect(
      visibleProfitOpportunities(rich).some(
        (lever) => lever.id === 'value_added_line',
      ),
    ).toBe(true);
  });

  test('M-02 specialty settlement names dispose_expired_finished_good for an expired finished lot', () => {
    const base = fundedState();
    const expiredState: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 100 },
      inventory: [
        ...base.inventory,
        {
          id: 'LOT-FIN-EXPIRED',
          productId: 'processed_butter',
          quantity: 5,
          unit: 'kg',
          valueCents: 50_000,
          processedFromLotId: 'LOT-RAW-1',
        },
      ],
      extendedSystems: {
        ...base.extendedSystems,
        valueAdded: {
          lines: [
            {
              id: 'VAL-butter-0-1-1',
              kind: 'butter',
              installedYearIndex: 0,
              installedDay: 1,
            },
          ],
          batches: [
            {
              id: 'VAL-BATCH-1',
              lineId: 'VAL-butter-0-1-1',
              outputLotId: 'LOT-FIN-EXPIRED',
              sourceLotId: 'LOT-RAW-1',
              sourceProductId: 'milk',
              kind: 'butter',
              producedYearIndex: 0,
              producedDay: 1,
              shelfLifeDays: 45,
              spoiled: false,
            },
          ],
          batchSequence: 1,
        },
      },
    };
    const settleTool = toolEntry(
      specialtyMarketToolEntries,
      'settle_specialty_contract',
    );
    const result = settleTool.invoke(
      expiredState,
      { lotId: 'LOT-FIN-EXPIRED', quantity: 1 },
      { catalog },
    ) as { code: string; data: { enablingTool?: string } };
    expect(result.code).toBe('EXPIRED_PRODUCT');
    expect(result.data.enablingTool).toBe('dispose_expired_finished_good');
  });
});
