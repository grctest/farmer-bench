import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  buyAutomationAsset,
  sellAutomationAsset,
} from '../src/farmbench/engine/automation-assets.ts';
import { applyRoutineProcedure } from '../src/farmbench/engine/routine-husbandry.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  raiseTransplants,
  restoreTransplantBatchAfterAbandonedPlanting,
  useTransplantBatch,
} from '../src/farmbench/engine/transplants.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#entity-ids]]
const SEED = 'entity-ids';

async function base(): Promise<FarmState> {
  const state = buildStartingState(await loadCatalogBundle());
  return { ...state, finance: { ...state.finance, cashCents: 100_000_000 } };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED }) as {
    code: string;
    state: FarmState;
  };
}

function withNursery(state: FarmState): { state: FarmState; fieldId: string } {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    state: {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              protectedStructure: {
                kind: 'nursery' as const,
                installedYearIndex: state.clock.yearIndex,
                installedDay: state.clock.day,
              },
            }
          : candidate,
      ),
    },
    fieldId: field.id,
  };
}

describe('monotonic entity ids', () => {
  test('transplant ids never repeat after a batch is consumed', async () => {
    const { state, fieldId } = withNursery(await base());
    const first = raiseTransplants(state, fieldId, 'pumpkin', 10, state.clock);
    if (!first.ok || first.batch === undefined) throw new Error('raise failed');
    const second = raiseTransplants(
      first.state,
      fieldId,
      'pumpkin',
      10,
      state.clock,
    );
    if (!second.ok || second.batch === undefined) {
      throw new Error('second raise failed');
    }
    const readyClock = {
      ...state.clock,
      yearIndex: first.batch.readyYearIndex,
      day: first.batch.readyDay,
    };
    const used = useTransplantBatch(
      second.state,
      fieldId,
      first.batch.id,
      readyClock,
    );
    if (!used.ok) throw new Error('use failed');
    const third = raiseTransplants(
      used.state,
      fieldId,
      'pumpkin',
      10,
      state.clock,
    );
    if (!third.ok || third.batch === undefined) throw new Error('third failed');
    const ids = [first.batch.id, second.batch.id, third.batch.id];
    expect(new Set(ids).size).toBe(3);
    expect(third.batch.id).toBe(`TRANS-${state.clock.yearIndex}-3`);
    expect(third.state.extendedSystems?.transplants?.sequence).toBe(3);
  });

  test('a legacy transplant save continues its id sequence', async () => {
    const { state, fieldId } = withNursery(await base());
    const seedBatch = raiseTransplants(
      state,
      fieldId,
      'pumpkin',
      10,
      state.clock,
    );
    if (!seedBatch.ok || seedBatch.batch === undefined) {
      throw new Error('seed raise failed');
    }
    const yearIndex = state.clock.yearIndex;
    const legacy: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: {
          batches: [
            { ...seedBatch.batch, id: `TRANS-${yearIndex}-1` },
            { ...seedBatch.batch, id: `TRANS-${yearIndex}-2` },
          ],
        },
      },
    };
    const next = raiseTransplants(legacy, fieldId, 'pumpkin', 10, state.clock);
    expect(next.ok).toBe(true);
    if (!next.ok || next.batch === undefined) throw new Error('raise failed');
    expect(next.batch.id).toBe(`TRANS-${yearIndex}-3`);
  });

  test('cancelled transplant planting restores its reserved batch', async () => {
    const { state, fieldId } = withNursery(await base());
    const raised = raiseTransplants(state, fieldId, 'pumpkin', 10, state.clock);
    if (!raised.ok || raised.batch === undefined)
      throw new Error('raise failed');
    const readyClock = {
      ...state.clock,
      yearIndex: raised.batch.readyYearIndex,
      day: raised.batch.readyDay,
    };
    const used = useTransplantBatch(
      raised.state,
      fieldId,
      raised.batch.id,
      readyClock,
    );
    if (!used.ok) throw new Error('use failed');
    const order = {
      id: 'WO-transplant-cancel',
      fieldId,
      operation: 'plant',
      status: 'active',
      effectData: {
        kind: 'plant_crop',
        cropId: 'pumpkin',
        transplantBatchSnapshot: raised.batch,
      },
    } as FarmState['workOrders'][number];
    const boundState = {
      ...used.state,
      workOrders: [...used.state.workOrders, order],
    };
    const recovered = restoreTransplantBatchAfterAbandonedPlanting(
      boundState,
      order,
    );
    expect(
      recovered.extendedSystems?.transplants?.batches.some(
        (batch) => batch.id === raised.batch?.id,
      ),
    ).toBe(true);
    expect(
      recovered.fields.find((field) => field.id === fieldId)
        ?.transplantBonusPct,
    ).toBeUndefined();
    expect(recovered.extendedSystems?.transplants?.sequence).toBe(1);
  });

  test('in-flight batches retain a slot in the nursery record cap', async () => {
    const { state, fieldId } = withNursery(await base());
    const raised = raiseTransplants(state, fieldId, 'pumpkin', 10, state.clock);
    if (!raised.ok || raised.batch === undefined)
      throw new Error('raise failed');
    const used = useTransplantBatch(raised.state, fieldId, raised.batch.id, {
      ...state.clock,
      yearIndex: raised.batch.readyYearIndex,
      day: raised.batch.readyDay,
    });
    if (!used.ok) throw new Error('use failed');
    const order = {
      id: 'WO-transplant-reserve',
      fieldId,
      operation: 'plant',
      status: 'active',
      effectData: {
        kind: 'plant_crop',
        cropId: 'pumpkin',
        transplantBatchSnapshot: raised.batch,
      },
    } as FarmState['workOrders'][number];
    let filled: FarmState = {
      ...used.state,
      workOrders: [...used.state.workOrders, order],
    };
    for (let index = 0; index < 11; index += 1) {
      const next = raiseTransplants(
        filled,
        fieldId,
        'pumpkin',
        10,
        state.clock,
      );
      if (!next.ok) throw new Error('expected reserved batch capacity');
      filled = next.state;
    }
    const full = raiseTransplants(filled, fieldId, 'pumpkin', 10, state.clock);
    expect(full.ok).toBe(false);
    if (!full.ok) expect(full.code).toBe('RECORD_CAP_EXCEEDED');
  });

  test('procedure ids carry year and herd and never repeat in the ring', async () => {
    const state = await base();
    const herdId = state.livestock[0]?.id ?? '';
    expect(herdId.length).toBeGreaterThan(0);
    const clock = { ...state.clock, yearIndex: 2, day: 120 };
    let current = state;
    const ids = new Set<string>();
    for (let index = 0; index < 23; index += 1) {
      const applied = applyRoutineProcedure(
        current,
        herdId,
        'tag_id',
        1,
        clock,
        SEED,
      );
      if (!applied.ok) throw new Error('procedure failed');
      current = applied.state;
      const records =
        current.livestock.find((herd) => herd.id === herdId)?.procedures ?? [];
      for (const record of records) ids.add(record.id);
    }
    expect(ids.size).toBe(23);
    const finalHerd = current.livestock.find((herd) => herd.id === herdId);
    expect(finalHerd?.procedureSequence).toBe(23);
    for (const id of ids) {
      expect(id).toContain(`PROC-${clock.yearIndex}-${herdId}-`);
    }
  });

  test('automation asset ids stay monotonic after a sale', async () => {
    const state = await base();
    const first = buyAutomationAsset(
      state,
      'security_camera',
      undefined,
      state.clock,
    );
    if (!first.ok) throw new Error('first purchase failed');
    const firstId =
      first.state.extendedSystems?.automationAssets?.assets[0]?.id;
    if (firstId === undefined) throw new Error('missing first asset id');
    const sold = sellAutomationAsset(first.state, firstId, state.clock);
    if (!sold.ok) throw new Error('sale failed');
    const second = buyAutomationAsset(
      sold.state,
      'security_camera',
      undefined,
      state.clock,
    );
    if (!second.ok) throw new Error('second purchase failed');
    const secondId =
      second.state.extendedSystems?.automationAssets?.assets[0]?.id;
    expect(firstId).not.toBe(secondId);
    expect(secondId).toBe('AUTO-ASSET-2');
  });
});

describe('domain record caps', () => {
  test('establish_paddock reports RECORD_CAP_EXCEEDED without mutation', async () => {
    const state = await base();
    const yearIndex = state.clock.yearIndex;
    const paddocks = Array.from({ length: 64 }, (_, index) => ({
      id: `PADDOCK-${yearIndex}-${index + 1}`,
      acres: 2,
      forageKgHa: 1_200,
      restDays: 0,
    }));
    const full: FarmState = { ...state, paddocks };
    const result = invoke('establish_paddock', full, {
      acres: 2,
      forageKgHa: 1_200,
    });
    expect(result.code).toBe('RECORD_CAP_EXCEEDED');
    expect(result.state).toBe(full);
    expect(result.state.paddocks).toHaveLength(64);
  });

  test('establish_paddock still allocates a monotonic id below the cap', async () => {
    const state = await base();
    const yearIndex = state.clock.yearIndex;
    const paddocks = Array.from({ length: 63 }, (_, index) => ({
      id: `PADDOCK-${yearIndex}-${index + 1}`,
      acres: 2,
      forageKgHa: 1_200,
      restDays: 0,
    }));
    const result = invoke(
      'establish_paddock',
      { ...state, paddocks },
      {
        acres: 2,
        forageKgHa: 1_200,
      },
    );
    expect(result.code).toBe('OK');
    expect(result.state.paddocks?.at(-1)?.id).toBe(`PADDOCK-${yearIndex}-64`);
    expect(result.state.programsState?.funds?.['paddock_seq']).toBe(64);
  });
});
