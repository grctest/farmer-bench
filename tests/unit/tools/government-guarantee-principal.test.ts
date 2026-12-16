/** A government guarantee is a term, never extra principal. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CREDIT_RATING_PREFIX,
} from '../../../src/farmbench/engine/credit.ts';
import { LENDER_FILED_DOC_PREFIX } from '../../../src/farmbench/engine/lender.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#government-guarantee-principal]]
const catalog = await loadCatalogBundle();

function stateWith(applications: readonly string[], day = 1): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, day },
    programsState: {
      applications: [
        ...(base.programsState?.applications ?? []),
        ...applications,
      ],
      funds: {},
    },
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing ${name}`);
  return tool.invoke(state, args, { catalog, seed: 'guarantee-principal' });
}

describe('government guarantee principal', () => {
  test('the disbursed principal equals the request, with the guarantee as a term', () => {
    const state = stateWith([
      `${CREDIT_RATING_PREFIX}A`,
      `${LENDER_FILED_DOC_PREFIX}cash_flow_projection:artifact-1`,
      `${LENDER_FILED_DOC_PREFIX}crop_plan`,
    ]);
    const requested = 10_000_000;
    const result = invoke('request_credit', state, {
      product: 'government_guaranteed',
      amountCents: requested,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['amountCents']).toBe(requested);
    expect(Number(data['guaranteedCents'])).toBeGreaterThan(0);
    expect(Number(data['guaranteedCents'])).toBeLessThan(requested);
    expect(Number(data['guaranteeFeeCents'])).toBeGreaterThanOrEqual(0);
    expect(Number(data['rateBps'])).toBeLessThanOrEqual(
      Number(data['baseRateBps']),
    );
    const scheduled = result.state.scheduled.at(-1);
    expect(scheduled?.amountCents).toBe(requested);
  });
});
