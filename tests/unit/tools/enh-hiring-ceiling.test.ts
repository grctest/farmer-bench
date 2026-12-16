/** Hiring ceilings: a named market candidate owns skill, reliability and no-show. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { hiringCostCents } from '../../../src/farmbench/engine/labour-management.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#enh-hiring-ceiling]]
const SEED = 'enh-hiring-ceiling';
const catalog = await loadCatalogBundle();

interface MarketCandidate {
  readonly index: number;
  readonly skill: number;
  readonly reliabilityScore: number;
  readonly wageAskCents: number;
}

interface HireMarket {
  readonly seasonPhase: string;
  readonly candidates: MarketCandidate[];
}

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function marketOf(state: FarmState): HireMarket {
  const market = invoke('get_hire_market', state, {});
  expect(market.code).toBe('OK');
  const data = dataOf(market);
  return {
    seasonPhase: data['seasonPhase'] as string,
    candidates: data['candidates'] as MarketCandidate[],
  };
}

function workerOf(state: FarmState, workerId: string) {
  const worker = (state.labour?.workers ?? []).find(
    (candidate) => candidate.id === workerId,
  );
  if (worker === undefined) throw new Error(`missing worker ${workerId}`);
  return worker;
}

describe('hire_worker market candidate ceilings', () => {
  test('a candidate hire uses the market skill, reliability and no-show', () => {
    const state = base();
    const { seasonPhase, candidates } = marketOf(state);
    const candidate = candidates[0];
    if (candidate === undefined) throw new Error('empty hire market');
    const hired = invoke('hire_worker', state, {
      workerId: 'W-MARKET',
      role: 'field',
      index: candidate.index,
    });
    expect(hired.code).toBe('OK');
    expect(workerOf(hired.state, 'W-MARKET').skill).toBe(candidate.skill);
    const data = dataOf(hired);
    expect(data['reliabilityScore']).toBe(candidate.reliabilityScore);
    expect(data['noShowProb']).toBe(1 - candidate.reliabilityScore);
    expect(data['hiringCostCents']).toBe(
      hiringCostCents(seasonPhase, candidate.reliabilityScore),
    );
    expect(data['ignoredArgs']).toBeUndefined();
  });

  test('a weak candidate cannot be declared perfect', () => {
    const state = base();
    const { seasonPhase, candidates } = marketOf(state);
    const weakest = candidates.reduce((left, right) =>
      right.reliabilityScore < left.reliabilityScore ? right : left,
    );
    expect(weakest.skill).toBeLessThan(2);
    expect(weakest.reliabilityScore).toBeLessThan(0.98);
    const hired = invoke('hire_worker', state, {
      workerId: 'W-WEAK',
      role: 'field',
      index: weakest.index,
      skill: 2,
      reliabilityScore: 0.98,
      noShowProb: 0,
    });
    expect(hired.code).toBe('OK');
    expect(workerOf(hired.state, 'W-WEAK').skill).toBe(weakest.skill);
    const data = dataOf(hired);
    expect(data['reliabilityScore']).toBe(weakest.reliabilityScore);
    expect(data['noShowProb']).toBe(1 - weakest.reliabilityScore);
    expect(data['hiringCostCents']).toBe(
      hiringCostCents(seasonPhase, weakest.reliabilityScore),
    );
    expect(data['ignoredArgs']).toMatchObject({
      skill: 2,
      reliabilityScore: 0.98,
      noShowProb: 0,
    });
  });

  test('an explicit skill without an index stays capped by the weekly pool', () => {
    const state = base();
    const poolMax = Math.max(
      ...marketOf(state).candidates.map((candidate) => candidate.skill),
    );
    const hired = invoke('hire_worker', state, {
      workerId: 'W-DECLARED',
      role: 'field',
      skill: 2,
    });
    expect(hired.code).toBe('OK');
    expect(workerOf(hired.state, 'W-DECLARED').skill).toBe(poolMax);
    expect(dataOf(hired)['ignoredArgs']).toMatchObject({ skill: 2 });
  });
});
