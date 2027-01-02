/** A government guarantee is a term, never extra principal. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  COMMERCIAL_DENIAL_PREFIX,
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
    const seeded = stateWith([
      `${CREDIT_RATING_PREFIX}A`,
      `${COMMERCIAL_DENIAL_PREFIX}equipment_term`,
      `${LENDER_FILED_DOC_PREFIX}0:cash_flow_projection:artifact-1`,
      `${LENDER_FILED_DOC_PREFIX}0:crop_plan`,
    ]);
    // A leveraged farm fails the calibrated commercial screen, which is the
    // documented prerequisite for the FSA guaranteed fallback.
    const state: FarmState = {
      ...seeded,
      finance: { ...seeded.finance, debtCents: 10_000_000 },
    };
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
