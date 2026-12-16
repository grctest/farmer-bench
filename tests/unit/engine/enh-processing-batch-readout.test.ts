/** Processing readout: persisted batch ids, shelf life and engine resale fees. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { auctionSettlement } from '../../../src/farmbench/engine/machinery.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceProcessingNight,
  buildProcessingLine,
  processValueAddedBatch,
  SHELF_LIFE_SPOILAGE_SHARE,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import { valueAddedToolEntries } from '../../../src/farmbench/tools/registry/value-added-processing.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-processing-batch-readout]]
const catalog = await loadCatalogBundle();

function invoke(
  entries: readonly OrderedToolDefinition[],
  name: string,
  state: FarmState,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing ${name}`);
  return entry.tool.invoke(state, {}, { catalog });
}

function processedState(): FarmState {
  const base = buildStartingState(catalog);
  const wealthy: FarmState = {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
    inventory: [
      ...base.inventory,
      {
        id: 'LOT-CHEESE-MILK',
        productId: 'milk',
        quantity: 100,
        unit: 'kg',
        valueCents: 500_000,
      },
    ],
  };
  const built = buildProcessingLine(wealthy, 'cheese', wealthy.clock);
  if (!built.ok) throw new Error('cheese line did not build');
  const processed = processValueAddedBatch(
    built.state,
    built.data.id,
    'LOT-CHEESE-MILK',
    built.state.clock,
    true,
  );
  if (!processed.ok) throw new Error('cheese batch did not process');
  return processed.state;
}

describe('processing readout provenance', () => {
  test('the shown batch id is the persisted id, not a UI mint', () => {
    const state = processedState();
    const persisted = state.extendedSystems?.valueAdded?.batches[0];
    if (persisted === undefined) throw new Error('missing persisted batch');
    const status = invoke(
      valueAddedToolEntries,
      'get_value_added_status',
      state,
    );
    const data = status.data as {
      batches: readonly { batchId: string; id: string; outputLotId: string }[];
    };
    expect(data.batches[0]?.batchId).toBe(persisted.id);
    expect(data.batches[0]?.id).toBe(persisted.id);
    expect(data.batches[0]?.outputLotId).toBe(persisted.outputLotId);
    const lot = state.inventory.find(
      (candidate) => candidate.id === persisted.outputLotId,
    );
    expect(lot?.processedFromLotId).toBe(persisted.sourceLotId);
  });

  test('shelf-life remaining and spoilage share are engine numbers', () => {
    const state = processedState();
    const batch = state.extendedSystems?.valueAdded?.batches[0];
    if (batch === undefined) throw new Error('missing persisted batch');
    const fresh = invoke(valueAddedToolEntries, 'get_value_added_status', state)
      .data as {
      batches: readonly {
        shelfLifeRemainingDays: number;
        spoilageSharePct: number;
      }[];
    };
    expect(fresh.batches[0]?.shelfLifeRemainingDays).toBe(batch.shelfLifeDays);
    expect(fresh.batches[0]?.spoilageSharePct).toBe(0);

    const expiredClock = {
      ...state.clock,
      day: state.clock.day + batch.shelfLifeDays,
    };
    const expiredState: FarmState = { ...state, clock: expiredClock };
    const afterNight = advanceProcessingNight(expiredState, expiredClock);
    const spoiled = afterNight.extendedSystems?.valueAdded?.batches[0];
    expect(spoiled?.spoiled).toBe(true);
    const stale = invoke(
      valueAddedToolEntries,
      'get_value_added_status',
      afterNight,
    ).data as {
      batches: readonly {
        shelfLifeRemainingDays: number;
        spoilageSharePct: number;
      }[];
    };
    expect(stale.batches[0]?.shelfLifeRemainingDays).toBe(0);
    expect(stale.batches[0]?.spoilageSharePct).toBe(
      Math.round(SHELF_LIFE_SPOILAGE_SHARE * 100),
    );
  });

  test('line resale fee lines come from the engine auction settlement', () => {
    const state = processedState();
    const line = state.extendedSystems?.valueAdded?.lines[0];
    if (line === undefined) throw new Error('missing processing line');
    const structure = state.structures.find(
      (candidate) => candidate.id === line.id,
    );
    if (structure === undefined) throw new Error('missing line structure');
    const status = invoke(
      valueAddedToolEntries,
      'get_value_added_status',
      state,
    ).data as {
      lines: readonly {
        id: string;
        resaleValueCents: number;
        resaleSettlement: {
          grossCents: number;
          commissionCents: number;
          transportCents: number;
          netCents: number;
        };
      }[];
    };
    const shown = status.lines.find((entry) => entry.id === line.id);
    expect(shown?.resaleValueCents).toBe(structure.resaleValueCents);
    expect(shown?.resaleSettlement).toEqual(
      auctionSettlement(structure.resaleValueCents),
    );
  });
});
