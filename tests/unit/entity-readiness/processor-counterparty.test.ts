/** Processor counterparty readiness regressions grounded in findings-and-fixes.md. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { getBuyerStanding } from '../../../src/farmbench/engine/buyer-standing.ts';
import { counterpartyKind } from '../../../src/farmbench/engine/negotiation.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getProcessorReputationScore,
  processorReputationKey,
  recordWelfareReputation,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import type { FarmState, HerdState } from '../../../src/farmbench/engine/state/types.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';
import { communityToolEntries } from '../../../src/farmbench/tools/registry/community.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'processor-counterparty';

function base(): FarmState {
  return buildStartingState(catalog);
}

function withLayerHerd(state: FarmState, head = 10): FarmState {
  const herd: HerdState = {
    id: 'H-PROC',
    speciesId: 'layer',
    head,
    valueCents: 0,
  };
  return { ...state, livestock: [herd] };
}

function invoke(
  entries: readonly OrderedToolDefinition[],
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new TypeError(`missing tool ${name}`);
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('PR-M1 per-processor reputation key is seeded and readable', () => {
  test('positive: every catalog processor key is seeded and get_reputation agrees', () => {
    const state = base();
    for (const processor of catalog.markets.processors ?? []) {
      expect(
        state.reputation?.counterparties[processorReputationKey(processor.id)],
      ).toBeDefined();
      expect(getProcessorReputationScore(state, processor.id)).toBe(50);
    }
    const read = invoke(communityToolEntries, 'get_reputation', state, {
      counterpartyId: processorReputationKey('prairie_processing'),
    });
    expect(read.code).toBe('OK');
    expect(dataOf(read)['score']).toBe(50);
  });

  test('negative: an unknown processor id still resolves to the base key', () => {
    const state = base();
    const key = processorReputationKey('unknown-processor');
    expect(state.reputation?.counterparties[key]).toBeUndefined();
  });
});

describe('PR-H1 every processor outlet enforces standing and debits the right key', () => {
  test('positive: a blacklisted processor is refused by send_to_processing', () => {
    const baseState = withLayerHerd(base());
    const blocked = adjustReputation(
      baseState,
      processorReputationKey('prairie_processing'),
      -50,
      'processor-counterparty test',
    );
    const result = invoke(marketsToolEntries, 'send_to_processing', blocked, {
      species: 'layer',
      headCount: 10,
    });
    expect(result.code).toBe('BUYER_SUSPENDED');
    expect(result.state.livestock[0]?.head).toBe(10);
  });

  test('positive: a county_lockup delivery moves only that processor key', () => {
    const state = withLayerHerd(base());
    const result = invoke(marketsToolEntries, 'send_to_processing', state, {
      species: 'layer',
      headCount: 10,
      processorId: 'county_lockup',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['processorStandingKey']).toBe(
      'processor:county_lockup',
    );
    expect(
      getProcessorReputationScore(result.state, 'county_lockup'),
    ).toBeGreaterThan(50);
    expect(
      getProcessorReputationScore(result.state, 'prairie_processing'),
    ).toBe(50);
  });

  test('negative: an unknown processorId is refused with no head removed', () => {
    const state = withLayerHerd(base());
    const result = invoke(marketsToolEntries, 'send_to_processing', state, {
      species: 'layer',
      headCount: 10,
      processorId: 'not-a-processor',
    });
    expect(result.code).toBe('UNKNOWN_PROCESSOR');
    expect(result.state.livestock[0]?.head).toBe(10);
  });
});

describe('PR-M3 welfare standing is volume-scaled and daily-capped', () => {
  test('positive: ten one-head deliveries match one ten-head delivery', () => {
    const state = base();
    const big = recordWelfareReputation(state, 'H-1', 90, 10);
    let small = state;
    for (let i = 0; i < 10; i += 1) {
      small = recordWelfareReputation(small, 'H-1', 90, 1);
    }
    expect(getProcessorReputationScore(small)).toBe(
      getProcessorReputationScore(big),
    );
  });

  test('negative: a zero-head call and a same-day retry are no-ops', () => {
    const state = base();
    expect(getProcessorReputationScore(recordWelfareReputation(state, 'H-1', 90, 0))).toBe(50);
    const once = recordWelfareReputation(state, 'H-1', 90, 10);
    const twice = recordWelfareReputation(once, 'H-1', 90, 10);
    expect(getProcessorReputationScore(twice)).toBe(
      getProcessorReputationScore(once),
    );
  });
});

describe('PR-L2 counterpartyKind understands catalog processor ids', () => {
  test('positive: a catalog processor key is a buyer', () => {
    expect(counterpartyKind('processor:prairie_processing')).toBe('buyer');
  });
  test('negative: an unknown processor id stays unknown', () => {
    expect(counterpartyKind('processor:unknown')).toBe('unknown');
  });
});

describe('PR-M2 processor watch band raises an alert', () => {
  test('positive: a watch-band processor standing raises an alert', () => {
    const watch = adjustReputation(
      withLayerHerd(base()),
      processorReputationKey('prairie_processing'),
      -30,
      'processor counterparty test',
    );
    const observation = buildObservation(watch) as {
      alerts?: readonly { id?: string }[];
    };
    expect(getProcessorReputationScore(watch, 'prairie_processing')).toBeLessThan(30);
    expect(
      observation.alerts?.some(
        (alert) => alert.id === 'contract:watch:processor:prairie_processing',
      ),
    ).toBe(true);
  });

  test('negative: neutral standing emits no processor alert', () => {
    const observation = buildObservation(withLayerHerd(base())) as {
      alerts?: readonly { id?: string }[];
    };
    expect(
      observation.alerts?.some((alert) =>
        (alert.id ?? '').startsWith('contract:watch:processor'),
      ),
    ).toBe(false);
  });
});

describe('PR-L1 below-standard welfare dock is bounded to one per day', () => {
  test('positive: a welfare-40 delivery docks once and a retry is a no-op', () => {
    const state = base();
    const docked = recordWelfareReputation(state, 'H-1', 40, 10);
    expect(getProcessorReputationScore(docked)).toBeLessThan(50);
    const retry = recordWelfareReputation(docked, 'H-1', 40, 10);
    expect(getProcessorReputationScore(retry)).toBe(
      getProcessorReputationScore(docked),
    );
  });

  test('negative: a welfare-50 delivery gains standing, not a dock', () => {
    const state = base();
    expect(getProcessorReputationScore(recordWelfareReputation(state, 'H-1', 50, 10))).toBeGreaterThan(50);
  });
});

describe('PR-H1 processor_delivery and non-processor sales respect the standing authority', () => {
  test('positive: processor_delivery refuses a blacklisted processor', () => {
    const blocked = adjustReputation(
      withLayerHerd(base()),
      processorReputationKey('prairie_processing'),
      -50,
      'processor counterparty test',
    );
    const result = manageLivestock(
      blocked,
      { action: 'processor_delivery', herdId: 'H-PROC', headCount: 10 },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('BUYER_SUSPENDED');
    expect(result.state.livestock[0]?.head).toBe(10);
  });

  test('positive: processor_delivery honours an explicit processorId', () => {
    const result = manageLivestock(
      withLayerHerd(base()),
      {
        action: 'processor_delivery',
        herdId: 'H-PROC',
        headCount: 10,
        processorId: 'county_lockup',
      },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect(getProcessorReputationScore(result.state, 'county_lockup')).toBeGreaterThan(50);
    expect(getProcessorReputationScore(result.state, 'prairie_processing')).toBe(50);
  });

  test('negative: a non-processor sell_product leaves processor standing untouched', () => {
    const state: FarmState = {
      ...base(),
      inventory: [
        ...base().inventory,
        {
          id: 'L-EGG-PROC',
          productId: 'eggs',
          quantity: 120,
          unit: 'egg',
          valueCents: 3200,
          grade: 'A',
          storageQuality: { storedYearIndex: 0, storedDay: 1 },
          origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
        },
      ],
    };
    const result = sellLivestockProduct(
      state,
      { product: 'eggs', quantity: 12 },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect(getProcessorReputationScore(result.state, 'prairie_processing')).toBe(50);
  });
});

describe('PR-M2 observation and queue expose processor standing', () => {
  test('positive: get_processor_queue includes the standing block', () => {
    const state = withLayerHerd(base());
    const result = invoke(marketsToolEntries, 'get_processor_queue', state, {});
    expect(result.code).toBe('OK');
    const standing = dataOf(result)['processorStanding'] as
      | Record<string, unknown>
      | undefined;
    expect(standing?.['score']).toBe(50);
    expect(standing?.['nextEnablingTool']).toBe('get_reputation');
  });

  test('positive: the sales slice carries processorStanding nextEnablingTool', () => {
    const state = withLayerHerd(base());
    expect(getBuyerStanding(state, processorReputationKey('prairie_processing')).score).toBe(50);
    const observation = buildObservation(state);
    const processing = (observation as { sales?: { processing?: { processorStanding?: { nextEnablingTool?: string } } } }).sales?.processing;
    expect(processing?.processorStanding?.nextEnablingTool).toBe('get_reputation');
  });
});
