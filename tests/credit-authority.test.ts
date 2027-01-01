/** Credit authority: persisted-rate readout, advisory fallback and lag disclosure. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  COMMERCIAL_DENIAL_PREFIX,
  CREDIT_FALLBACK_ADVISORY_LAG_DAYS,
  CREDIT_RATING_PREFIX,
  creditDecision,
  creditLastApplicationDay,
  creditProductAvailable,
  creditRateBps,
  creditSettlementDay,
  DEFAULT_PRIME_PCT,
} from '../src/farmbench/engine/credit.ts';
import { LENDER_FILED_DOC_PREFIX } from '../src/farmbench/engine/lender.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#credit-authority]]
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
  return tool.invoke(state, args, { catalog, seed: 'credit-authority' });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

describe('credit authority: rate separation', () => {
  test('get_credit_status keeps rateBps on the persisted rating', () => {
    const state = stateWith([]);
    const result = invoke('get_credit_status', state, {
      whatIf: true,
      rating: 'A',
      product: 'equipment_term',
      rateBps: 1,
      tenorDays: 2,
    });
    const data = dataOf(result);
    expect(data['rateBps']).toBe(
      creditRateBps('equipment_term', 'B', DEFAULT_PRIME_PCT),
    );
    expect(data['authoritativeRating']).toBe('B');
    expect(data['rating']).toBe('A');
    const hypothetical = data['hypothetical'] as Record<string, unknown>;
    expect(hypothetical['rateBps']).toBe(
      creditRateBps('equipment_term', 'A', DEFAULT_PRIME_PCT),
    );
    expect(data['ignoredArgs']).toContain('rateBps');
    expect(data['ignoredArgs']).toContain('tenorDays');
  });

  test('get_lender_status keeps rateBps on the persisted rating', () => {
    const state = stateWith([]);
    const result = invoke('get_lender_status', state, {
      whatIf: true,
      rating: 'A',
      rateBps: 1,
      termDays: 2,
    });
    const data = dataOf(result);
    expect(data['rateBps']).toBe(
      creditRateBps('operating_line', 'B', DEFAULT_PRIME_PCT),
    );
    const hypothetical = data['hypothetical'] as Record<string, unknown>;
    expect(hypothetical['rateBps']).toBe(
      creditRateBps('operating_line', 'A', DEFAULT_PRIME_PCT),
    );
    expect(data['ignoredArgs']).toContain('rateBps');
    expect(data['ignoredArgs']).toContain('termDays');
  });
});

describe('credit advisory fallback and lag disclosure', () => {
  test('the 14-day fallback is published advisory without a disbursement', () => {
    expect(CREDIT_FALLBACK_ADVISORY_LAG_DAYS).toBe(14);
    const fallback = creditDecision('C', 1_000_000, 'government_direct');
    expect(fallback.approved).toBe(false);
    expect(fallback.product).toBe('government_guaranteed');
    expect(fallback.lagDays).toBe(CREDIT_FALLBACK_ADVISORY_LAG_DAYS);

    const state = stateWith([]);
    const result = invoke('request_credit', state, {
      product: 'government_direct',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('CREDIT_DENIED');
    const data = dataOf(result);
    expect(data['advisoryOnly']).toBe(true);
    expect(data['fallbackDisbursementScheduled']).toBe(false);
    expect(data['availabilityReason']).toBe('COMMERCIAL_DENIAL_REQUIRED');
    expect(result.state.scheduled.length).toBe(state.scheduled.length);
  });

  test('settlement helpers disclose the last same-year application day', () => {
    expect(creditLastApplicationDay('government_direct', 'C')).toBe(305);
    expect(creditSettlementDay(0, 350, 60)).toEqual({
      yearIndex: 1,
      day: 45,
      crossYear: true,
    });
    expect(creditSettlementDay(0, 305, 60)).toEqual({
      yearIndex: 0,
      day: 365,
      crossYear: false,
    });
  });

  test('get_credit_status discloses cross-year settlement', () => {
    const state = stateWith(
      [
        `${CREDIT_RATING_PREFIX}C`,
        COMMERCIAL_DENIAL_PREFIX,
        `${LENDER_FILED_DOC_PREFIX}cash_flow_projection:artifact-1`,
        `${LENDER_FILED_DOC_PREFIX}crop_plan`,
      ],
      350,
    );
    const data = dataOf(invoke('get_credit_status', state));
    expect(data['processingLagDays']).toBe(60);
    expect(data['nextApplicationDay']).toBe(45);
    expect(data['nextApplicationYearIndex']).toBe(1);
    expect(data['crossYearSettlement']).toBe(true);
    expect(data['lastApplicationDay']).toBe(305);
    expect(
      (data['lastApplicationDayByRating'] as Record<string, unknown>)['C'],
    ).toBe(305);
  });

  test('request_credit refuses a cross-year disbursement with the cutoff day', () => {
    const seeded = stateWith(
      [
        `${CREDIT_RATING_PREFIX}C`,
        COMMERCIAL_DENIAL_PREFIX,
        `${LENDER_FILED_DOC_PREFIX}0:cash_flow_projection:artifact-1`,
        `${LENDER_FILED_DOC_PREFIX}0:crop_plan`,
      ],
      350,
    );
    // A levered farm fails the commercial screen, which is what makes
    // government_direct available after the denial is on record.
    const state: FarmState = {
      ...seeded,
      finance: { ...seeded.finance, debtCents: 10_000_000 },
    };
    const result = invoke('request_credit', state, {
      product: 'government_direct',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('LEAD_TIME_EXCEEDS_HORIZON');
    const data = dataOf(result);
    expect(data['nextApplicationDay']).toBe(305);
    expect(data['crossYearSettlement']).toBe(true);
    expect(data['disbursementYearIndex']).toBe(1);
    expect(data['disbursementDay']).toBe(45);
  });
});

describe('credit availability and ignored caller pricing', () => {
  test('request_credit checks availability before creditDecision', () => {
    expect(creditProductAvailable('equipment_term', 'C').reason).toBe(
      'RATING_TOO_LOW',
    );
    const state = stateWith([`${CREDIT_RATING_PREFIX}C`], 10);
    const result = invoke('request_credit', state, {
      product: 'equipment_term',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('CREDIT_DENIED');
    const data = dataOf(result);
    expect(data['availabilityReason']).toBe('RATING_TOO_LOW');
    expect(data['advisoryOnly']).toBe(true);
  });

  test('caller rate and tenor keys are echoed but never authoritative', () => {
    const state = stateWith([`${CREDIT_RATING_PREFIX}A`], 10);
    const result = invoke('request_credit', state, {
      product: 'equipment_term',
      amountCents: 1_000_000,
      rateBps: 1,
      baseRateBps: 2,
      primePct: 3,
      tenorDays: 4,
      termDays: 5,
      lagDays: 6,
      processingLagDays: 7,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['rateBps']).toBe(
      creditRateBps('equipment_term', 'A', DEFAULT_PRIME_PCT),
    );
    for (const key of [
      'rateBps',
      'baseRateBps',
      'primePct',
      'tenorDays',
      'termDays',
      'lagDays',
      'processingLagDays',
    ]) {
      expect(data['ignoredArgs']).toContain(key);
    }
  });
});
