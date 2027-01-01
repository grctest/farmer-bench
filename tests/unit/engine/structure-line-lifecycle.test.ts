/** Structure/line lifecycle: a sold structure must never leave a live line. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buildPostharvestLine,
  decommissionPostharvestLine,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  decommissionProcessingLine,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import { structuresToolEntries } from '../../../src/farmbench/tools/registry/structures.ts';

// @lat: [[unit-engine#Engine unit tests#structure-line-lifecycle]]
const catalog = await loadCatalogBundle();

function wealthy(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
  };
}

function sellTool() {
  const entry = structuresToolEntries.find(
    (candidate) => candidate.tool.name === 'sell_structure',
  );
  if (entry === undefined) throw new TypeError('missing sell_structure');
  return entry.tool;
}

function dataOf(result: { readonly data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('structure and processing-line lifecycle', () => {
  test('positive: an unrelated barn still sells', () => {
    const state = buildStartingState(catalog);
    const sold = sellTool().invoke(state, { structureId: 'barn' });
    expect(sold.code).toBe('OK');
    expect(sold.state.structures.some((item) => item.id === 'barn')).toBe(
      false,
    );
    expect(sold.state.finance.cashCents).toBeGreaterThan(
      state.finance.cashCents,
    );
  });

  test('negative: a live butter-line structure is refused and posts nothing', () => {
    const base = wealthy();
    const built = buildProcessingLine(base, 'butter', base.clock);
    if (!built.ok) throw new TypeError('butter line build failed');
    const lineId = built.data.id;
    const cashBefore = built.state.finance.cashCents;
    const refused = sellTool().invoke(built.state, { structureId: lineId });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    const data = dataOf(refused);
    expect(String(data['reason'])).toContain('value-added');
    expect(data['enablingTool']).toBe('decommission_processing_line');
    expect(refused.state).toBe(built.state);
    expect(refused.state.finance.cashCents).toBe(cashBefore);
    expect(refused.state.structures.some((item) => item.id === lineId)).toBe(
      true,
    );
    expect(
      refused.state.extendedSystems?.valueAdded?.lines.some(
        (line) => line.id === lineId,
      ),
    ).toBe(true);
  });

  test('decommission releases the line, so processing returns UNKNOWN_ID and the structure sells', () => {
    const base = wealthy();
    const built = buildProcessingLine(base, 'butter', base.clock);
    if (!built.ok) throw new TypeError('butter line build failed');
    const lineId = built.data.id;
    const decommissioned = decommissionProcessingLine(built.state, lineId);
    expect(decommissioned.ok).toBe(true);
    if (!decommissioned.ok) throw new TypeError('decommission failed');
    expect(
      decommissioned.state.extendedSystems?.valueAdded?.lines,
    ).toHaveLength(0);
    expect(
      decommissioned.state.structures.some((item) => item.id === lineId),
    ).toBe(true);
    const processed = processValueAddedBatch(
      decommissioned.state,
      lineId,
      'LOT-NONE',
      decommissioned.state.clock,
    );
    expect(processed.ok).toBe(false);
    if (processed.ok) throw new TypeError('processing survived decommission');
    expect(processed.code).toBe('UNKNOWN_ID');
    const sold = sellTool().invoke(decommissioned.state, {
      structureId: lineId,
    });
    expect(sold.code).toBe('OK');
  });

  test('post-harvest line structure follows the same lifecycle', () => {
    const base = wealthy();
    const built = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!built.ok) throw new TypeError('post-harvest line build failed');
    const lineId =
      built.state.extendedSystems?.postharvest?.lines.at(-1)?.id ?? '';
    expect(lineId).not.toBe('');
    const refused = sellTool().invoke(built.state, { structureId: lineId });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(refused)['enablingTool']).toBe(
      'decommission_postharvest_line',
    );
    expect(refused.state).toBe(built.state);
    const decommissioned = decommissionPostharvestLine(built.state, lineId);
    expect(decommissioned.ok).toBe(true);
    if (!decommissioned.ok) throw new TypeError('decommission failed');
    const processed = processHarvestLot(
      decommissioned.state,
      'LOT-NONE',
      lineId,
      decommissioned.state.clock,
    );
    expect(processed.ok).toBe(false);
    if (processed.ok) throw new TypeError('processing survived decommission');
    expect(processed.code).toBe('UNKNOWN_ID');
  });

  test('VA-01: a rebuilt post-harvest line after decommission allocates a fresh id', () => {
    const base = wealthy();
    const first = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!first.ok) throw new TypeError('first build failed');
    const firstId = first.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (firstId === undefined) throw new TypeError('missing first id');
    const decommissioned = decommissionPostharvestLine(first.state, firstId);
    expect(decommissioned.ok).toBe(true);
    if (!decommissioned.ok) throw new TypeError('decommission failed');
    const rebuilt = buildPostharvestLine(
      decommissioned.state,
      'wash_pack',
      decommissioned.state.clock,
    );
    expect(rebuilt.ok).toBe(true);
    if (!rebuilt.ok) throw new TypeError('rebuild failed');
    const secondId =
      rebuilt.state.extendedSystems?.postharvest?.lines[0]?.id ?? '';
    expect(secondId).not.toBe(firstId);
    expect(rebuilt.state.structures.map((item) => item.id)).toContain(firstId);
    expect(rebuilt.state.structures.map((item) => item.id)).toContain(secondId);
    expect(() => assertStateInvariants(rebuilt.state)).not.toThrow();
  });

  test('negative: a hand-crafted duplicate post-harvest line id fails the invariant', () => {
    const base = wealthy();
    const built = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!built.ok) throw new TypeError('build failed');
    const line = built.state.extendedSystems?.postharvest?.lines[0];
    if (line === undefined) throw new TypeError('missing line');
    const duplicated: FarmState = {
      ...built.state,
      extendedSystems: {
        ...built.state.extendedSystems,
        postharvest: {
          lines: [line, { ...line, kind: 'hydro_cooler' }],
          lineHighWater: 1,
        },
      },
    };
    expect(() => assertStateInvariants(duplicated)).toThrow();
  });

  test('decommission is refused while a finished batch is active', () => {
    const base = wealthy();
    const built = buildProcessingLine(base, 'cheese', base.clock);
    if (!built.ok) throw new TypeError('cheese line build failed');
    const lineId = built.data.id;
    const withMilk: FarmState = {
      ...built.state,
      inventory: [
        ...built.state.inventory,
        {
          id: 'LOT-MILK-LINE',
          productId: 'milk',
          quantity: 10,
          unit: 'kg',
          valueCents: 100_000,
        },
      ],
    };
    const processed = processValueAddedBatch(
      withMilk,
      lineId,
      'LOT-MILK-LINE',
      withMilk.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('processing failed');
    const refused = decommissionProcessingLine(processed.state, lineId);
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new TypeError('decommission ignored a live batch');
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(refused)['enablingTool']).toBe('sell_direct');
    const outputLotId =
      processed.state.extendedSystems?.valueAdded?.batches.at(-1)
        ?.outputLotId ?? '';
    expect(outputLotId).not.toBe('');
    // Simulate the finished lot leaving inventory (sold or disposed).
    const cleared: FarmState = {
      ...processed.state,
      inventory: processed.state.inventory.filter(
        (lot) => lot.id !== outputLotId,
      ),
    };
    const decommissioned = decommissionProcessingLine(cleared, lineId);
    expect(decommissioned.ok).toBe(true);
  });
});
