/** Acceptance regressions for the veterinarian entity-readiness fixes (VET-01..VET-08). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  consultationAlerts,
  consultationsFor,
  requestConsultation,
} from '../../../src/farmbench/engine/consultation.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getReputationScore,
  reputationPriceMultiplier,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-veterinarian]]
const SEED = 'contractors-veterinarian';
const BRIEF = 'Several cows are lame and the herd needs a diagnosis plan';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withVetScore(state: FarmState, score: number): FarmState {
  return adjustReputation(
    state,
    COUNTERPARTY.vet,
    score - getReputationScore(state, COUNTERPARTY.vet),
    'test seed',
  );
}

function withDisease(state: FarmState, herdId: string): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId
        ? {
            ...herd,
            healthPct: 60,
            disease: {
              pathogen: 'respiratory',
              severity: 0.4,
              daysRemaining: 10,
              quarantined: true,
            },
          }
        : herd,
    ),
  };
}

function book(state: FarmState, brief = BRIEF): ToolInvocationResult {
  return invoke('manage_consultation', state, {
    action: 'request',
    specialistId: 'vet',
    topic: 'health',
    brief,
  });
}

function dueState(state: FarmState): FarmState {
  const arrival = consultationsFor(state)[0];
  if (arrival === undefined) throw new Error('no consult to resolve');
  return {
    ...state,
    clock: clockAtTick(
      (arrival.arrivalYearIndex * 365 + arrival.arrivalDay - 1) * 4 +
        PHASES.indexOf(state.clock.phase),
    ),
  };
}

describe('contractors/veterinarian entity-readiness fixes', () => {
  test('VET-01 positive: persisted standing prices the consult and rises on booking', async () => {
    const low = withVetScore(await base(), 15);
    const high = withVetScore(await base(), 85);
    const pricey = requestConsultation(low, 'vet', 'health', BRIEF, low.clock);
    const cheap = requestConsultation(high, 'vet', 'health', BRIEF, high.clock);
    if (!pricey.ok || !cheap.ok) throw new Error('consult request failed');
    expect(pricey.data.costCents).toBe(
      Math.round(25_000 * (2 - reputationPriceMultiplier(15))),
    );
    expect(cheap.data.costCents).toBe(
      Math.round(25_000 * (2 - reputationPriceMultiplier(85))),
    );
    expect(pricey.data.costCents).toBeGreaterThan(cheap.data.costCents);
    expect(getReputationScore(pricey.state, COUNTERPARTY.vet)).toBe(16);
    expect(() => assertStateInvariants(pricey.state)).not.toThrow();
  });

  test('VET-01 positive: reply settlement updates standing with bounded confidence', async () => {
    const state = book(withVetScore(await base(), 80));
    if (state.code !== 'OK') throw new Error('booking failed');
    expect(getReputationScore(state.state, COUNTERPARTY.vet)).toBe(81);
    const due = dueState(state.state);
    const resolved = advanceConsultationNight(due, due.clock, SEED);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.suggestion).toBeDefined();
    expect(reply?.confidence).toBeGreaterThanOrEqual(0.3);
    expect(reply?.confidence).toBeLessThanOrEqual(1);
    expect(getReputationScore(resolved, COUNTERPARTY.vet)).not.toBe(81);
    expect(() => assertStateInvariants(resolved)).not.toThrow();
  });

  test('VET-01 negative: caller-supplied standing arguments are ignored', async () => {
    const fresh = await base();
    const plain = book(fresh);
    const forged = invoke('manage_consultation', fresh, {
      action: 'request',
      specialistId: 'vet',
      topic: 'health',
      brief: BRIEF,
      reputationScore: 100,
      standing: 'trusted',
    });
    expect(plain.code).toBe('OK');
    expect(forged.code).toBe('OK');
    expect(dataOf(forged)['costCents']).toBe(dataOf(plain)['costCents']);
    expect(getReputationScore(forged.state, COUNTERPARTY.vet)).toBe(
      getReputationScore(plain.state, COUNTERPARTY.vet),
    );
    expect(forged.state.ledger).toEqual(plain.state.ledger);
    expect(fallbackArgKeysFor('manage_consultation')).not.toContain(
      'reputationScore',
    );
  });

  test('VET-01 positive: vet-visit fee and standing come from state', async () => {
    const sick = await base();
    const herdId = sick.livestock[0]?.id;
    if (herdId === undefined) throw new Error('no herd');
    const low = withDisease(withVetScore(sick, 15), herdId);
    const high = withDisease(withVetScore(sick, 85), herdId);
    const lowScript = invoke('issue_vet_script', low, {
      herdId,
      kind: 'vet_visit',
    });
    const highScript = invoke('issue_vet_script', high, {
      herdId,
      kind: 'vet_visit',
    });
    expect(lowScript.code).toBe('OK');
    expect(highScript.code).toBe('OK');
    const pricey = invoke('manage_livestock', lowScript.state, {
      action: 'call_vet',
      herdId,
    });
    const cheap = invoke('manage_livestock', highScript.state, {
      action: 'call_vet',
      herdId,
    });
    expect(pricey.code).toBe('OK');
    expect(cheap.code).toBe('OK');
    expect(Number(dataOf(pricey)['feeCents'])).toBeGreaterThan(
      Number(dataOf(cheap)['feeCents']),
    );
    expect(getReputationScore(pricey.state, COUNTERPARTY.vet)).toBe(17);
  });

  test('VET-02 positive: status publishes brief quality, budget and next tool', async () => {
    const state = book(await base());
    if (state.code !== 'OK') throw new Error('booking failed');
    const status = invoke('manage_consultation', state.state, {
      action: 'status',
    });
    const data = dataOf(status);
    expect(data['requestsUsed']).toBe(1);
    expect(
      (data['perSpecialistUsed'] as Record<string, number> | undefined)?.[
        'vet'
      ],
    ).toBe(1);
    expect((data['vetStanding'] as { score: number } | undefined)?.score).toBe(
      51,
    );
    const request = (data['requests'] as Record<string, unknown>[])[0];
    expect(Number(request?.['briefQuality'])).toBeGreaterThan(0);
    const alerts = consultationAlerts(state.state);
    expect(alerts[0]?.enablingTool).toBe('manage_livestock action=call_vet');
    expect(alerts[0]?.deadlineDay).toBe(
      consultationsFor(state.state)[0]?.arrivalDay,
    );
  });

  test('VET-02 negative: fresh and resolved consults publish no pending alert', async () => {
    const fresh = await base();
    const status = invoke('manage_consultation', fresh, { action: 'status' });
    expect(dataOf(status)['requestsUsed']).toBe(0);
    expect(dataOf(status)['perSpecialistUsed']).toEqual({});
    expect(consultationAlerts(fresh)).toHaveLength(0);
    const state = book(fresh);
    if (state.code !== 'OK') throw new Error('booking failed');
    const due = dueState(state.state);
    const resolved = advanceConsultationNight(due, due.clock, SEED);
    expect(consultationAlerts(resolved)).toHaveLength(0);
  });

  test('VET-04 positive: pregnancy check persists a readable outcome once', async () => {
    const state = await base();
    const herdId = state.livestock[0]?.id;
    if (herdId === undefined) throw new Error('no herd');
    const result = invoke('manage_livestock', state, {
      action: 'pregnancy_check',
      herdId,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['bred']).toBe(false);
    expect(dataOf(result)['pregCheckRecordId']).toBe(`HP-${herdId}-preg_check`);
    expect(result.state.ledger.postings).toHaveLength(
      state.ledger.postings.length + 1,
    );
    const health = invoke('get_herd_health_status', result.state, { herdId });
    const tasks =
      (dataOf(health)['tasks'] as
        | { kind: string; result?: number }[]
        | undefined) ?? [];
    expect(
      tasks.some((task) => task.kind === 'preg_check' && task.result === 0),
    ).toBe(true);
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('VET-04 negative: insufficient cash leaves no record and no posting', async () => {
    const fresh = await base();
    const broke: FarmState = {
      ...fresh,
      finance: { ...fresh.finance, cashCents: 0 },
    };
    const result = invoke('manage_livestock', broke, {
      action: 'pregnancy_check',
      herdId: fresh.livestock[0]?.id ?? '',
    });
    expect(result.code).toBe('INSUFFICIENT_FUNDS');
    expect(result.state).toBe(broke);
  });

  test('VET-03 vet-signed procedures require a persisted, procedure-specific script', async () => {
    const fresh = await base();
    const herdId = fresh.livestock[0]?.id;
    if (herdId === undefined) throw new Error('no herd');
    const sick = withDisease(fresh, herdId);
    const vetCall = invoke('manage_livestock', sick, {
      action: 'call_vet',
      herdId,
    });
    expect(vetCall.code).toBe('VET_SCRIPT_REQUIRED');
    expect(dataOf(vetCall)['enablingTool']).toBe('issue_vet_script');
    expect(vetCall.state).toBe(sick);
    const euthanasia = invoke('euthanize_livestock', sick, {
      herdId,
      headCount: 1,
      reason: 'irreversible suffering',
    });
    expect(euthanasia.code).toBe('VET_SCRIPT_REQUIRED');
    const visitScript = invoke('issue_vet_script', sick, {
      herdId,
      kind: 'vet_visit',
    });
    expect(visitScript.code).toBe('OK');
    expect(visitScript.state.extendedSystems?.vetScripts?.[0]?.kind).toBe(
      'vet_visit',
    );
    expect(
      invoke('manage_livestock', visitScript.state, {
        action: 'call_vet',
        herdId,
      }).code,
    ).toBe('OK');
    expect(
      invoke('euthanize_livestock', visitScript.state, {
        herdId,
        headCount: 1,
        reason: 'irreversible suffering',
      }).code,
    ).toBe('VET_SCRIPT_REQUIRED');
    const euthScript = invoke('issue_vet_script', visitScript.state, {
      herdId,
      kind: 'euthanasia',
    });
    expect(euthScript.code).toBe('OK');
    const settled = invoke('euthanize_livestock', euthScript.state, {
      herdId,
      headCount: 1,
      reason: 'irreversible suffering',
    });
    expect(settled.code).toBe('OK');
    assertStateInvariants(settled.state);
  });

  test('VET-05 positive: a health consult with livestock succeeds', async () => {
    const state = book(await base());
    expect(state.code).toBe('OK');
    expect(consultationsFor(state.state)).toHaveLength(1);
  });

  test('VET-05 negative: a health consult without livestock is rejected', async () => {
    const fresh = await base();
    const empty: FarmState = { ...fresh, livestock: [] };
    const result = requestConsultation(
      empty,
      'vet',
      'health',
      BRIEF,
      empty.clock,
    );
    if (result.ok) throw new Error('expected a no-herd rejection');
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(empty);
    expect(result.state.finance.cashCents).toBe(empty.finance.cashCents);
  });

  test('VET-05 negative: a long brief cannot mint cash or publish hidden truth', async () => {
    const state = book(await base(), BRIEF.repeat(200));
    if (state.code !== 'OK') throw new Error('booking failed');
    const due = dueState(state.state);
    const resolved = advanceConsultationNight(due, due.clock, SEED);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.confidence).toBeLessThanOrEqual(1);
    expect(resolved.finance.cashCents).toBe(state.state.finance.cashCents);
    const status = invoke('manage_consultation', resolved, {
      action: 'status',
    });
    const request = (
      dataOf(status)['requests'] as Record<string, unknown>[]
    )[0];
    expect(
      Object.keys(request ?? {}).some((key) =>
        /truth|disease|pathogen/i.test(key),
      ),
    ).toBe(false);
  });

  test('VET-08 positive: cancel removes an unreplied consult and refunds before arrival', async () => {
    const state = book(await base());
    if (state.code !== 'OK') throw new Error('booking failed');
    const id = consultationsFor(state.state)[0]?.id ?? '';
    const postings = state.state.ledger.postings.length;
    const result = invoke('manage_consultation', state.state, {
      action: 'cancel',
      id,
    });
    expect(result.code).toBe('OK');
    const refundCents = Number(dataOf(result)['refundCents']);
    expect(refundCents).toBeGreaterThan(0);
    expect(consultationsFor(result.state)).toHaveLength(0);
    expect(result.state.ledger.postings).toHaveLength(postings + 1);
    expect(result.state.finance.cashCents).toBe(
      state.state.finance.cashCents + refundCents,
    );
    expect(consultationAlerts(result.state)).toHaveLength(0);
  });

  test('VET-08 negative: resolved or unknown ids reject without state change', async () => {
    const state = book(await base());
    if (state.code !== 'OK') throw new Error('booking failed');
    const due = dueState(state.state);
    const resolved = advanceConsultationNight(due, due.clock, SEED);
    const id = consultationsFor(resolved)[0]?.id ?? '';
    const late = invoke('manage_consultation', resolved, {
      action: 'cancel',
      id,
    });
    expect(late.code).toBe('PRECONDITION_FAILED');
    expect(late.state).toBe(resolved);
    const unknown = invoke('manage_consultation', resolved, {
      action: 'cancel',
      id: 'CONSULT-does-not-exist',
    });
    expect(unknown.code).toBe('NOT_FOUND');
    expect(unknown.state).toBe(resolved);
    expect(fallbackArgKeysFor('manage_consultation')).toContain('id');
  });
});
