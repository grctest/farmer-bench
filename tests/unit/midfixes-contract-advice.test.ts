/** Deduped acceptance regressions for non-market advice dedup and free reads. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#midfixes-contract-advice]]
const SEED = 'midfixes-contract-advice';
const catalog = await loadCatalogBundle();

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

describe('midfixes: advice request keys cover every topic', () => {
  test('a repeated weather read is deduped and spends owner hours once', () => {
    const state = buildStartingState(catalog);
    const first = invoke('get_advice', state, {
      source: 'neighbour_coffee',
      topic: 'weather',
    });
    expect(first.code).toBe('OK');
    const second = invoke('get_advice', first.state, {
      source: 'neighbour_coffee',
      topic: 'weather',
    });
    expect(second.code).toBe('DUPLICATE_ADVICE_REQUEST');
    expect(second.state).toBe(first.state);
    const expectedKey = `advice:neighbour_coffee:weather:${state.clock.yearIndex}:${state.clock.day}`;
    expect(
      second.state.extendedSystems?.infoNetwork?.adviceRequestKeys ?? [],
    ).toContain(expectedKey);
  });

  test('a different weather topic or day still books a fresh read', () => {
    const state = buildStartingState(catalog);
    const first = invoke('get_advice', state, {
      source: 'neighbour_coffee',
      topic: 'weather',
    });
    const otherTopic = invoke('get_advice', first.state, {
      source: 'neighbour_coffee',
      topic: 'heat',
    });
    expect(otherTopic.code).toBe('OK');
    const nextDay: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: 2, ticks: 4 },
    };
    const nextDayRead = invoke('get_advice', nextDay, {
      source: 'neighbour_coffee',
      topic: 'weather',
    });
    expect(nextDayRead.code).toBe('OK');
  });
});

describe('midfixes: zero-cost reads ignore negative cash', () => {
  test('a 0c read succeeds on negative cash and still charges owner time', () => {
    const state: FarmState = {
      ...buildStartingState(catalog),
      finance: { ...buildStartingState(catalog).finance, cashCents: -1 },
    };
    const free = invoke('get_advice', state, {
      source: 'extension_bulletin',
      topic: 'weather',
    });
    expect(free.code).toBe('OK');
    expect(free.state.ledger.postings.length).toBe(
      state.ledger.postings.length,
    );
    expect(
      free.state.extendedSystems?.infoNetwork?.adviceOwnerHoursToday,
    ).toBeGreaterThan(0);
  });

  test('a paid read on negative cash is still refused', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: -1 },
    };
    const paid = invoke('get_advice', state, {
      source: 'market_analyst',
      topic: 'price',
    });
    expect(paid.code).toBe('INSUFFICIENT_FUNDS');
    expect(paid.state).toBe(state);
  });
});
