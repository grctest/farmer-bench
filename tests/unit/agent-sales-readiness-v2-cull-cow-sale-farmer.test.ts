/**
 * Regression coverage for the cull-cow-sale sales-readiness v2 lens:
 * shared engine cull quote across outlets, transport welfare on both outlets,
 * state-derived cull reads, observation discovery, one canonical enabling tool
 * and a deterministic cull settlement ticket.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  CULL_CLASS_DISCOUNT,
  cullQuoteForHerdState,
  cullSettlementTicketId,
} from '../../src/farmbench/engine/livestock-cull-quote.ts';
import {
  CULL_CLASS_MULTIPLIER,
  cullPriceCurve,
} from '../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v2-cull-cow-sale-farmer';

function dairyHerd(patch: Partial<HerdState> = {}): HerdState {
  const starter = buildStartingState(catalog).livestock[0];
  if (starter === undefined) throw new Error('no starter herd');
  const copy = { ...starter } as Record<string, unknown>;
  for (const key of ['breeding', 'individuals', 'cohorts', 'movements']) {
    delete copy[key];
  }
  return {
    ...(copy as unknown as HerdState),
    id: 'H-CULL-1',
    speciesId: 'dairy_cow',
    head: 5,
    valueCents: 350_000,
    daysSinceBirth: 400,
    avgWeightKg: 650,
    conditionScore: 3,
    scc: 900,
    lactationDay: 120,
    ...patch,
  };
}

function stateWithHerd(herd: HerdState): FarmState {
  const base = buildStartingState(catalog);
  return { ...base, livestock: [herd] } as FarmState;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
): ReturnType<NonNullable<ReturnType<typeof findTool>>['invoke']> {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

let seq = 0;
async function call(
  session: ReturnType<typeof createSession>,
  name: string,
  args: unknown,
) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `cull-v2-${seq}`);
}

async function sessionWithHerds(herds: readonly HerdState[]) {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      livestock: [...session.run.state.livestock, ...herds],
    },
  } as unknown as typeof session.run;
  return session;
}

describe('F-01 both cull outlets settle the same engine quote', () => {
  test('cull_livestock and manage_livestock action:sell agree per head', async () => {
    const session = await sessionWithHerds([
      dairyHerd({ id: 'H-OUTLET-A', conditionScore: 2, scc: 900 }),
      dairyHerd({ id: 'H-OUTLET-B', conditionScore: 2, scc: 900 }),
    ]);
    const cull = await call(session, 'cull_livestock', {
      herdId: 'H-OUTLET-A',
      headCount: 5,
    });
    const sell = await call(session, 'manage_livestock', {
      action: 'sell',
      herdId: 'H-OUTLET-B',
      head: 5,
    });
    expect(cull.code).toBe('OK');
    expect(sell.code).toBe('OK');
    const cullData = cull.data as Record<string, unknown>;
    const sellData = sell.data as Record<string, unknown>;
    expect(cullData['priceCentsPerHead']).toBe(sellData['priceCentsPerHead']);
    expect(cullData['cullClass']).toBe('dairy_cow');
    expect(sellData['cullClass']).toBe('dairy_cow');
    // The curve actually discounted the listed base value.
    expect(cullData['priceCentsPerHead'] as number).toBeLessThan(
      cullData['listedPriceCentsPerHead'] as number,
    );
  });
});

describe('F-02 cull_livestock honours caller transport welfare', () => {
  test('careful transport pays more than poor and poor records a violation', () => {
    const careful = invoke(
      'cull_livestock',
      stateWithHerd(dairyHerd({ id: 'H-CAR' })),
      {
        herdId: 'H-CAR',
        headCount: 5,
        transportCondition: 'careful',
        transportHours: 4,
      },
    );
    const poor = invoke(
      'cull_livestock',
      stateWithHerd(dairyHerd({ id: 'H-POOR' })),
      {
        herdId: 'H-POOR',
        headCount: 5,
        transportCondition: 'poor',
        transportHours: 12,
      },
    );
    expect(careful.code).toBe('OK');
    expect(poor.code).toBe('OK');
    const carefulData = careful.data as Record<string, unknown>;
    const poorData = poor.data as Record<string, unknown>;
    expect(poorData['payoutCents'] as number).toBeLessThan(
      carefulData['payoutCents'] as number,
    );
    expect(poorData['welfareViolation']).toBe(true);
    expect(poorData['transportCondition']).toBe('poor');
    expect(poorData['transportHours']).toBe(12);
    expect(poorData['transportScore'] as number).toBeLessThan(
      carefulData['transportScore'] as number,
    );
  });

  test('an invalid transport condition is refused before any mutation', () => {
    const state = stateWithHerd(dairyHerd({ id: 'H-BAD' }));
    const result = invoke('cull_livestock', state, {
      herdId: 'H-BAD',
      headCount: 5,
      transportCondition: 'bogus',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
    expect((result.data as { allowed: string[] }).allowed).toEqual([
      'careful',
      'standard',
      'poor',
    ]);
  });
});

describe('F-03/F-11 get_cull_quote derives state class and names the live outlet', () => {
  test('quotes the state cull class/condition and enables manage_livestock sell', () => {
    const state = stateWithHerd(dairyHerd({ id: 'H-Q', conditionScore: 2 }));
    const quote = invoke('get_cull_quote', state, { herdId: 'H-Q' });
    expect(quote.code).toBe('OK');
    const data = quote.data as Record<string, unknown>;
    expect(data['cullClass']).toBe('dairy_cow');
    expect(data['enablingTool']).toBe('manage_livestock action:sell');
    const expected = cullQuoteForHerdState(
      state,
      state.livestock[0] as HerdState,
    );
    expect(data['priceCentsPerHead']).toBe(expected.priceCentsPerHead);
  });
});

describe('F-04/F-06 observation and status expose cull class and quote', () => {
  test('get_herd_status publishes daysSinceBirth, cullClass, monthsLate and quote', async () => {
    const session = await sessionWithHerds([
      dairyHerd({ id: 'H-STATUS', conditionScore: 2, scc: 900 }),
    ]);
    const status = await call(session, 'get_herd_status', {
      herdId: 'H-STATUS',
    });
    expect(status.code).toBe('OK');
    const herd = (status.data as { herds: Record<string, unknown>[] }).herds[0];
    expect(herd['daysSinceBirth']).toBe(400);
    expect(herd['cullClass']).toBe('dairy_cow');
    expect(typeof herd['monthsLate']).toBe('number');
    expect(herd['cullQuoteCentsPerHead'] as number).toBeGreaterThan(0);
  });

  test('get_observation keeps sales.culls on a full seed observation', async () => {
    const session = await sessionWithHerds([
      dairyHerd({ id: 'H-SLICE', conditionScore: 2, scc: 900 }),
    ]);
    const obs = await call(session, 'get_observation', {});
    expect(obs.code).toBe('OK');
    const sales = (obs.data as { sales?: Record<string, unknown> }).sales;
    const culls = sales === undefined ? undefined : sales['culls'];
    expect(Array.isArray(culls)).toBe(true);
    const row = (culls as Record<string, unknown>[])[0];
    expect(row?.['enablingTool']).toBe('manage_livestock action:sell');
    expect(row?.['cullClass']).toBe('dairy_cow');
  });

  test('the sell_cull opportunity reaches the no-counterparty sale', async () => {
    const session = await sessionWithHerds([dairyHerd({ id: 'H-OPP' })]);
    const obs = await call(session, 'get_observation', {});
    const opportunities = (
      obs.data as { opportunities: Record<string, unknown>[] }
    ).opportunities;
    const sellCull = opportunities.find((row) => row['id'] === 'sell_cull');
    expect(sellCull?.['tool']).toBe('manage_livestock');
    expect(sellCull?.['enablingTool']).toBe('manage_livestock action:sell');
  });
});

describe('F-08 one cull class multiplier table', () => {
  test('ready is explicit full price and not_ready clears below prime', () => {
    expect(CULL_CLASS_DISCOUNT).toBe(CULL_CLASS_MULTIPLIER);
    const ready = cullPriceCurve({
      cullClass: 'ready',
      basePriceCentsPerHead: 1000,
      monthsLate: 0,
    });
    expect(ready.cullClass).toBe('prime');
    expect(ready.multiplier).toBe(1);
    const notReady = cullPriceCurve({
      cullClass: 'not_ready',
      basePriceCentsPerHead: 1000,
      monthsLate: 0,
    });
    expect(notReady.cullClass).toBe('not_ready');
    expect(notReady.multiplier).toBe(0.85);
  });
});

describe('F-09/F-12 genetics retirement and settlement ticket parity', () => {
  test('both outlets stamp a deterministic settlement ticket and retire genetics', () => {
    const state = stateWithHerd(dairyHerd({ id: 'H-TIX' }));
    const ticket = cullSettlementTicketId(
      state,
      state.livestock[0] as HerdState,
    );
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-TIX',
      headCount: 2,
    });
    expect(cull.code).toBe('OK');
    const cullData = cull.data as Record<string, unknown>;
    expect(cullData['settlementTicketId']).toBe(ticket);
    const culledGenetics = (cull.state.genetics?.records ?? []).filter(
      (record) => record.herdId === 'H-TIX' && record.status === 'culled',
    );
    expect(culledGenetics.length).toBe(2);

    const sell = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: 'H-TIX',
      head: 2,
    });
    expect(sell.code).toBe('OK');
    const sellData = sell.data as Record<string, unknown>;
    expect(sellData['settlementTicketId']).toBe(ticket);
    const soldGenetics = (sell.state.genetics?.records ?? []).filter(
      (record) => record.herdId === 'H-TIX' && record.status === 'culled',
    );
    expect(soldGenetics.length).toBe(2);
    const saleMovement = (sell.state.livestock[0]?.movements ?? []).find(
      (movement) => movement.kind === 'sale',
    );
    expect(saleMovement?.settlementTicketId).toBe(ticket);
  });
});
