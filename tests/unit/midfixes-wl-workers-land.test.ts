/** Acceptance tests for worker/land Medium/Low standing and observation fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { communityTermsMultiplier } from '../../src/farmbench/engine/community.ts';
import {
  adjustReputation,
  getReputationScore,
  recordViolationReputation,
} from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#midfixes-wl-workers-land]]
const catalog = await loadCatalogBundle();
const SEED = 'midfixes-wl-community';

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('CF-04 — get_reputation publishes the applied neighbour terms multiplier', () => {
  test('the published multiplier matches the neighbour standing actually used', () => {
    const state = base();
    const neutral = dataOf(
      invoke('get_reputation', state, {
        counterpartyId: 'neighbour:neighbour-orchard',
      }),
    );
    expect(neutral['termsMultiplier']).toBe(communityTermsMultiplier(50));
    const strained: FarmState = {
      ...state,
      neighbours: (state.neighbours ?? []).map((neighbour) =>
        neighbour.id === 'neighbour-orchard'
          ? { ...neighbour, standing: 20 }
          : neighbour,
      ),
    };
    const read = dataOf(
      invoke('get_reputation', strained, {
        counterpartyId: 'neighbour:neighbour-orchard',
      }),
    );
    expect(read['termsMultiplier']).toBe(communityTermsMultiplier(20));
    expect(read['termsMultiplier']).not.toBe(neutral['termsMultiplier']);
  });
});

describe('RG-02 — one missed filing applies one published regulator hit', () => {
  test('the compliance schedule follow-up does not double-charge the score', () => {
    const state = base();
    const charged = recordViolationReputation(state, 'acreage_report', true);
    expect(getReputationScore(charged, 'regulator')).toBe(38);
    const followedUp = adjustReputation(
      charged,
      'regulator',
      -3,
      'acreage_report late',
    );
    expect(getReputationScore(followedUp, 'regulator')).toBe(38);
  });

  test('a different violation on the same day still applies its own hit', () => {
    const state = base();
    const first = recordViolationReputation(state, 'acreage_report', true);
    const second = recordViolationReputation(first, 'nitrogen_budget', false);
    expect(getReputationScore(second, 'regulator')).toBe(34);
  });

  test('a clean day keeps the neutral score', () => {
    const state = base();
    expect(getReputationScore(state, 'regulator')).toBe(50);
  });
});
