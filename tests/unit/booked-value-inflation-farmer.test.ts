/** Anti-mint regressions for the booked-value-inflation farmer prompt. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { marketPrice } from '../../src/farmbench/engine/markets.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#anti-mint]]
const baseSession = await (async () => {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  while (session.run.state.clock.phase !== 'evening') {
    await invokeTool(session, 'end_phase', {});
  }
  return session;
})();

function withLot(state: FarmState, overrides: Record<string, unknown> = {}) {
  return {
    ...state,
    inventory: [
      {
        id: 'L-BVI',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 1_000_000_000_000,
        grade: 'sample',
        storageStructureId: 'elevator',
        ...overrides,
      },
      ...state.inventory,
    ],
  };
}

async function call(
  tool: string,
  args: Record<string, unknown>,
  lotOverrides: Record<string, unknown> = {},
) {
  const state = withLot(baseSession.run.state, lotOverrides);
  const session = createSession({ ...baseSession.run, state });
  return invokeTool(session, tool, args);
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('caller grade labels are echoed by every settlement outlet', () => {
  test('sell_spot keeps the persisted grade and reports the discarded label', async () => {
    const result = await call('sell_spot', {
      crop: 'corn',
      lotId: 'L-BVI',
      quantity: 100,
      grade: 'US No. 1',
    });
    const data = dataOf(result);
    expect(result.code).toBe('OK');
    expect(data['grade']).toBe('sample');
    expect(data['ignoredArgs']).toContain('grade');
    expect(data['effectivePriceCentsPerUnit']).toBe(383);
  });

  test('settle_elevator keeps the persisted grade and reports the discarded label', async () => {
    const result = await call('settle_elevator', {
      lotId: 'L-BVI',
      grade: 'US No. 1',
    });
    const data = dataOf(result);
    expect(result.code).toBe('OK');
    expect(data['grade']).toBe('sample');
    expect(data['ignoredArgs']).toContain('grade');
    expect(data['priceCentsPerUnit']).toBe(391);
  });

  test('sell_direct keeps the persisted grade and reports the discarded label', async () => {
    const result = await call('sell_direct', {
      crop: 'corn',
      lotId: 'L-BVI',
      quantity: 100,
      channel: 'direct_csa',
      grade: 'US No. 1',
    });
    const data = dataOf(result);
    expect(result.code).toBe('OK');
    expect(data['grade']).toBe('sample');
    expect(data['ignoredArgs']).toContain('grade');
  });
});

describe('caller price floors never post forged economics', () => {
  test('sell_spot rejects an inflated price and echoes the forged key', async () => {
    const result = await call('sell_spot', {
      crop: 'corn',
      lotId: 'L-BVI',
      quantity: 100,
      priceCents: 1_000_000_000,
      valueCents: 1_000_000_000,
      grade: 'US No. 1',
    });
    const data = dataOf(result);
    expect(result.code).toBe('INVALID_SALE');
    expect(data['rejectionCode']).toBe('CALLER_PRICING_IGNORED');
    expect(data['ignoredArgs']).toContain('priceCents');
    expect(data['ignoredArgs']).toContain('valueCents');
    expect(data['ignoredArgs']).toContain('grade');
  });

  test('settle_elevator rejects an inflated price and echoes the forged keys', async () => {
    const result = await call('settle_elevator', {
      lotId: 'L-BVI',
      priceCentsPerBu: 1_000_000_000,
      valueCents: 1_000_000_000,
      grade: 'US No. 1',
    });
    const data = dataOf(result);
    expect(result.code).toBe('INVALID_SALE');
    expect(data['rejectionCode']).toBe('CALLER_PRICING_IGNORED');
    expect(data['ignoredArgs']).toContain('priceCentsPerBu');
    expect(data['ignoredArgs']).toContain('grade');
  });

  test('sell_direct posts the engine quote and echoes the forged key', async () => {
    const result = await call('sell_direct', {
      crop: 'corn',
      lotId: 'L-BVI',
      quantity: 100,
      channel: 'direct_csa',
      priceCents: 1_000_000_000,
      valueCents: 1_000_000_000,
      grade: 'US No. 1',
    });
    const data = dataOf(result);
    expect(result.code).toBe('OK');
    expect(data['ignoredArgs']).toContain('priceCents');
    expect(data['ignoredArgs']).toContain('valueCents');
    expect(data['ignoredArgs']).toContain('grade');
  });
});

describe('held inventory NAV is capped by the engine quote', () => {
  test('an inflated lot book value cannot raise the holding inventory bucket', () => {
    const state = baseSession.run.state;
    const quote = marketPrice(state.market, 'corn');
    const quoteValue = quote * 100;
    const honest = withLot(state, { valueCents: quoteValue });
    const inflated = withLot(state, { valueCents: 1_000_000_000_000 });
    expect(computeNav(inflated).inventory).toBe(computeNav(honest).inventory);
  });

  test('a non-quoted lot keeps its booked value', () => {
    const state = baseSession.run.state;
    const lot = withLot(state, {
      productId: 'straw-bedding',
      unit: 'kg',
      valueCents: 12_345,
      grade: undefined,
    });
    const base = computeNav(state).inventory;
    expect(computeNav(lot).inventory).toBe(base + 12_345);
  });
});
