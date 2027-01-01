/** Custom-hire operator v6 regressions: wage authority, posted offers, observation, driver. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  OFF_FARM_MAX_HOURS_PER_CALL,
  OFF_FARM_WAGE_CENTS_PER_HOUR,
} from '../../../src/farmbench/engine/ancillary-income.ts';
import {
  CUSTOM_JOB_POSTED_RATE_CENTS,
  CUSTOM_JOB_POSTED_UNITS,
  publishedCustomJobOffers,
} from '../../../src/farmbench/engine/custom-job-market.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runLifecycleDriver } from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#custom-job market delivery]]
const catalog = await loadCatalogBundle();

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: 'custom-hire-v6' });
}

describe('custom-hire operator v6 tool contracts', () => {
  test('worker wage is an engine authority, not a caller argument', () => {
    const state = buildStartingState(catalog);
    const result = invoke('record_ancillary_income', state, {
      offFarmHours: 1,
      wageCentsPerHour: 999_999,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      grossCents: number;
      ignoredArgs?: string[];
    };
    expect(data.grossCents).toBe(OFF_FARM_WAGE_CENTS_PER_HOUR);
    expect(data.ignoredArgs).toContain('wageCentsPerHour');
  });

  test('off-farm hours beyond the per-call ceiling are refused', () => {
    const state = buildStartingState(catalog);
    const result = invoke('record_ancillary_income', state, {
      offFarmHours: OFF_FARM_MAX_HOURS_PER_CALL + 1,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
  });

  test('wage-only income past the dominance guard is blocked', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        ancillary: {
          incomeCents: 4_000_000,
          capYearIndex: base.clock.yearIndex,
          capDay: base.clock.day,
          capPhase: base.clock.phase === 'night' ? 'evening' : base.clock.phase,
          recordedThisPhaseCents: 0,
        },
      },
    };
    const result = invoke('record_ancillary_income', state, {
      offFarmHours: 1,
    });
    expect(result.code).toBe('ANCILLARY_DOMINANCE');
  });

  test('post_custom_offer derives terms and rejects duplicate ids', () => {
    const state = buildStartingState(catalog);
    const posted = invoke('post_custom_offer', state, {
      offerId: 'POST-V6',
      rateCents: 999_999,
      units: 500,
    });
    expect(posted.code).toBe('OK');
    const data = posted.data as { ignoredArgs?: string[] };
    expect(data.ignoredArgs).toContain('rateCents');
    expect(data.ignoredArgs).toContain('units');
    const offer = publishedCustomJobOffers(posted.state).find(
      (candidate) => candidate.offerId === 'POST-V6',
    );
    expect(offer?.rateCents).toBe(CUSTOM_JOB_POSTED_RATE_CENTS);
    expect(offer?.units).toBe(CUSTOM_JOB_POSTED_UNITS);
    const duplicate = invoke('post_custom_offer', posted.state, {
      offerId: 'POST-V6',
      rateCents: 1,
      units: 1,
    });
    expect(duplicate.code).toBe('ALREADY_SETTLED');
    const ids = publishedCustomJobOffers(posted.state).map(
      (candidate) => candidate.offerId,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('quote_custom_job is read-only in every phase with a closed schema', () => {
    const quote = findTool('quote_custom_job');
    if (quote === undefined) throw new Error('missing quote_custom_job');
    expect(quote.phase).toBe('*');
    expect(quote.readOnly).toBe(true);
    const schema = quote.inputSchema as {
      properties: Record<string, unknown>;
    };
    expect(Object.keys(schema.properties).sort()).toEqual([
      'id',
      'offerId',
      'offer_id',
    ]);
    const accept = findTool('accept_custom_job');
    expect(accept?.phase).toBe('M/A/E');
  });

  test('observation publishes the published neighbour offers', () => {
    const state = buildStartingState(catalog);
    const observation = buildObservation(state);
    const customJobs = (
      observation as {
        customJobs?: readonly {
          offerId: string;
          deadlineDay: number;
          enablingTool: string | null;
        }[];
      }
    ).customJobs;
    expect(customJobs?.length ?? 0).toBeGreaterThan(0);
    const offers = publishedCustomJobOffers(state);
    for (const job of customJobs ?? []) {
      expect(offers.some((offer) => offer.offerId === job.offerId)).toBe(true);
    }
    expect(customJobs?.[0]?.enablingTool).toBe('accept_custom_job');
  });

  test('the 365-day driver exercises the custom-hire service tool loop', async () => {
    const result = await runLifecycleDriver(
      'custom_hire_year',
      'scenario-custom-hire-operator',
      5,
      { traceCalls: true },
    );
    expect(result.outcome).toBe('completed');
    const tools = new Set(
      (result.driverCallTrace ?? []).map((call) => call.tool),
    );
    for (const expected of [
      'get_contractor_market',
      'quote_custom_job',
      'accept_custom_job',
      'get_machinery_status',
      'get_reputation',
    ]) {
      expect(tools.has(expected)).toBe(true);
    }
  });
});
