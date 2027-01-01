/** Acceptance regressions for the accountant entity-readiness fixes (F-01..F-08). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PeriodClosedError } from '../../../src/farmbench/core/errors.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  CONSULT_SUGGESTIONS,
  consultationsFor,
  consultEnablingTool,
  MIN_PROJECTION_QUALITY,
  requestConsultation,
  resolveProjectionArtifact,
  resolveSecondOpinion,
  SPECIALISTS,
  verifiedProjectionDocumentKeys,
} from '../../../src/farmbench/engine/consultation.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  lenderFiledDocuments,
  lenderPackageStatus,
  lenderStandingBand,
} from '../../../src/farmbench/engine/lender.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  measuredTaxIncomeCents,
  prepaidTaxCents,
  recordPurchaseBasis,
  taxPrepaidCents,
} from '../../../src/farmbench/engine/tax.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import {
  type ToolInvocationResult,
  toolStatusForCode,
} from '../../../src/farmbench/tools/registry-types.ts';
import { classifyToolError } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-accountant]]
const SEED = 'contractors-accountant';
const BRIEF =
  'Please prepare a cash flow projection and review the section 179 election basis';
const THIN_BRIEF = 'twelve chars !!';
const LONG_BRIEF = BRIEF.repeat(6);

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

function book(
  state: FarmState,
  brief = BRIEF,
  requestKey?: string,
): ToolInvocationResult {
  return invoke('manage_consultation', state, {
    action: 'request',
    specialistId: 'accountant',
    topic: 'finance',
    brief,
    ...(requestKey === undefined ? {} : { requestKey }),
  });
}

function dueState(state: FarmState, id?: string): FarmState {
  const arrival =
    (id === undefined
      ? consultationsFor(state).at(-1)
      : consultationsFor(state).find((request) => request.id === id)) ??
    undefined;
  if (arrival === undefined) throw new Error('no consult to resolve');
  return {
    ...state,
    clock: clockAtTick(
      (arrival.arrivalYearIndex * 365 + arrival.arrivalDay - 1) * 4 +
        PHASES.indexOf(state.clock.phase),
    ),
  };
}

function resolve(state: FarmState, id?: string, seed = SEED): FarmState {
  const due = dueState(state, id);
  return advanceConsultationNight(due, due.clock, seed);
}

function filedDocumentsOf(state: FarmState): string[] {
  return lenderFiledDocuments(state.programsState?.applications ?? []);
}

/** Seeds the persisted evidence the LM-03 lender-package gate requires. */
function withLenderEvidence(state: FarmState, yearIndex: number): FarmState {
  const field = state.fields[0];
  const existingPlans = state.extendedSystems?.cropPlans?.plans ?? [];
  const withCropPlan =
    field === undefined
      ? state
      : {
          ...state,
          extendedSystems: {
            ...state.extendedSystems,
            cropPlans: {
              plans: [
                ...existingPlans,
                {
                  id: `CP-ACC-${yearIndex}-${existingPlans.length}`,
                  fieldId: field.id,
                  cropId: 'corn',
                  yearIndex,
                  plannedAcres: field.acres,
                  targetYieldBuPerAcre: 180,
                  seedCostCentsPerAcre: 100,
                  fertilizerCostCentsPerAcre: 100,
                  chemicalCostCentsPerAcre: 100,
                  expectedPriceCentsPerBu: 460,
                },
              ],
            },
          },
        };
  const withPolicy =
    (state.insurance?.policies?.length ?? 0) > 0
      ? withCropPlan
      : {
          ...withCropPlan,
          insurance: {
            policies: [
              ...(state.insurance?.policies ?? []),
              {
                policyId: 'POL-ACC-EVIDENCE',
                coverageLevel: 0.8,
                unitStructure: 'basic' as const,
                fields: [],
                insuredAcres: 0,
                aph: 0,
                projectedPriceCents: 0,
                premiumCents: 0,
                subsidyPct: 0,
                salesClosingDay: 30,
                acreageReportDay: 30,
                premiumDueDay: 30,
              },
            ],
          },
        };
  const applications = withPolicy.programsState?.applications ?? [];
  const priorTax = `tax_filed:${yearIndex - 1}:`;
  return yearIndex >= 1 &&
    !applications.some((entry) => entry.startsWith(priorTax))
    ? {
        ...withPolicy,
        programsState: {
          applications: [...applications, `${priorTax}0:0:0`],
          funds: withPolicy.programsState?.funds ?? {},
        },
      }
    : withPolicy;
}

describe('contractors/accountant entity-readiness fixes', () => {
  test('F-01 positive: a resolved finance consult persists a state-derived projection deliverable', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const reply = consultationsFor(resolved).find(
      (request) => request.id === id,
    );
    expect(reply?.deliverable).toBeDefined();
    expect(reply?.deliverable?.kind).toBe('cash_flow_projection');
    expect(reply?.deliverable?.documentKey).toBe(
      `lender_doc:cash_flow_projection:${id}`,
    );
    expect(reply?.deliverable?.basisDay).toBeGreaterThanOrEqual(1);
    expect(reply?.deliverable?.quality).toBeGreaterThan(0);
    expect(filedDocumentsOf(resolved)).toContain('cash_flow_projection');
    expect(
      verifiedProjectionDocumentKeys(resolved).has(
        reply?.deliverable?.documentKey ?? '',
      ),
    ).toBe(true);
    expect(() => assertStateInvariants(resolved)).not.toThrow();
  });

  test('F-01 negative: non-finance consults and unfunded requests produce no deliverable', async () => {
    const state = await base();
    const agronomist = invoke('manage_consultation', state, {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: BRIEF,
    });
    expect(agronomist.code).toBe('OK');
    const resolved = resolve(agronomist.state);
    expect(consultationsFor(resolved)[0]?.deliverable).toBeUndefined();
    expect(verifiedProjectionDocumentKeys(resolved).size).toBe(0);
    const broke: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 0 },
    };
    const rejected = book(broke);
    expect(rejected.code).toBe('INSUFFICIENT_FUNDS');
    expect(consultationsFor(rejected.state)).toHaveLength(0);
    expect(rejected.state.ledger).toEqual(broke.ledger);
  });

  test('F-02 positive: status publishes accountant price, lag, accuracy, bias and topics before booking', async () => {
    const status = invoke('manage_consultation', await base(), {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const specialists = dataOf(status)['specialists'] as
      | Record<string, unknown>[]
      | undefined;
    const accountant = specialists?.find(
      (entry) => entry['id'] === 'accountant',
    );
    expect(accountant).toMatchObject({
      costCents: 20_000,
      lagDays: 5,
      accuracy: 0.88,
      bias: 0.02,
      conflict: false,
    });
    expect(accountant?.['topics']).toEqual(['finance']);
    expect(SPECIALISTS.accountant.costCents).toBe(20_000);
  });

  test('F-02/F-08 negative: an unknown specialist is rejected without a charge or status pollution', async () => {
    const state = await base();
    const result = invoke('manage_consultation', state, {
      action: 'request',
      specialistId: 'psychic',
      topic: 'finance',
      brief: BRIEF,
    });
    expect(result.code).toBe('UNKNOWN_SPECIALIST');
    expect(dataOf(result)['specialistId']).toBe('psychic');
    expect(toolStatusForCode(result.code)).toBe('rejected');
    expect(result.state).toBe(state);
    const status = invoke('manage_consultation', result.state, {
      action: 'status',
    });
    expect(dataOf(status)['requestsUsed']).toBe(0);
  });

  test('F-03 positive: a verified accountant artifact completes the lender package', async () => {
    // A complete LM-03 package needs prior-year evidence, so the filing runs
    // in year 1 where the prior tax return and a crop plan can exist.
    const yearOne = {
      ...(await base()),
      clock: clockAtTick(365 * 4),
    };
    const booked = book(withLenderEvidence(yearOne, 1));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const before = lenderPackageStatus(filedDocumentsOf(booked.state));
    expect(before.complete).toBe(false);
    expect(
      lenderStandingBand({
        openBreaches: 0,
        packageComplete: before.complete,
        rating: 'A',
      }),
    ).toBe('WATCH');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const reply = consultationsFor(resolved).find(
      (request) => request.id === id,
    );
    const artifact = reply?.deliverable?.documentKey;
    if (artifact === undefined) throw new Error('no projection artifact');
    expect(resolveProjectionArtifact(resolved, artifact)?.consultId).toBe(id);
    const filed = invoke('file_lender_package', resolved, {
      documents: [
        'balance_sheet',
        'prior_year_tax_return',
        'insurance_proof',
        'lease_copies',
        'crop_plan',
        artifact,
      ],
    });
    expect(filed.code).toBe('OK');
    expect(dataOf(filed)['verifiedProjection']).toBe(true);
    expect(lenderPackageStatus(filedDocumentsOf(filed.state)).complete).toBe(
      true,
    );
    expect(
      lenderStandingBand({
        openBreaches: 0,
        packageComplete: true,
        rating: 'A',
      }),
    ).toBe('STRONG');
  });

  test('F-03 negative: name-only or foreign-specialist projection markers are rejected', async () => {
    const resolved = resolve(book(await base()).state);
    const before = resolved.programsState?.applications ?? [];
    const nameOnly = invoke('file_lender_package', resolved, {
      documents: ['cash_flow_projection'],
    });
    expect(nameOnly.code).toBe('MISSING_DOCUMENT');
    expect(nameOnly.state.programsState?.applications ?? []).toEqual(before);
    expect(
      resolveProjectionArtifact(resolved, 'lender_doc:cash_flow_projection:x'),
    ).toBeNull();
    const foreign = invoke('manage_consultation', resolved, {
      action: 'request',
      specialistId: 'union_rep',
      topic: 'labour',
      brief: BRIEF,
    });
    expect(foreign.code).toBe('OK');
    const foreignId = consultationsFor(foreign.state).at(-1)?.id ?? '';
    const forged = invoke('file_lender_package', foreign.state, {
      documents: [`lender_doc:cash_flow_projection:${foreignId}`],
    });
    expect(forged.code).toBe('MISSING_DOCUMENT');
    expect(forged.state.programsState?.applications ?? []).toEqual(
      foreign.state.programsState?.applications ?? [],
    );
  });

  test('F-04 positive: finance advice quality is state-derived and grades the suggestion', async () => {
    const state = await base();
    const lowBooked = book(state, THIN_BRIEF);
    const highBooked = book(state, LONG_BRIEF);
    if (lowBooked.code !== 'OK' || highBooked.code !== 'OK') {
      throw new Error('booking failed');
    }
    let low: FarmState | undefined;
    let high: FarmState | undefined;
    for (let index = 0; index < 40; index += 1) {
      const seed = `contractors-accountant-${index}`;
      if (low === undefined) {
        const candidate = resolve(lowBooked.state, undefined, seed);
        const reply = consultationsFor(candidate)[0];
        if ((reply?.confidence ?? 1) < 0.5) low = candidate;
      }
      if (high === undefined) {
        const candidate = resolve(highBooked.state, undefined, seed);
        const reply = consultationsFor(candidate)[0];
        if ((reply?.confidence ?? 0) > 0.85) high = candidate;
      }
      if (low !== undefined && high !== undefined) break;
    }
    if (low === undefined || high === undefined) {
      throw new Error('could not find low and high seeded rolls');
    }
    const lowReply = consultationsFor(low)[0];
    const highReply = consultationsFor(high)[0];
    expect(lowReply?.suggestion).toBe('seek_second_opinion');
    expect(['no_action', 'change_plan']).toContain(highReply?.suggestion ?? '');
    expect(lowReply?.deliverable?.quality).toBeLessThan(
      highReply?.deliverable?.quality ?? 0,
    );
    expect(verifiedProjectionDocumentKeys(low).size).toBe(0);
    expect(verifiedProjectionDocumentKeys(high).size).toBe(1);
  });

  test('F-04 negative: non-finance specialists keep their seeded suggestion path', async () => {
    const state = await base();
    const booked = invoke('manage_consultation', state, {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: BRIEF,
    });
    if (booked.code !== 'OK') throw new Error('booking failed');
    const first = resolve(booked.state, undefined, SEED);
    const second = resolve(booked.state, undefined, SEED);
    expect(consultationsFor(first)[0]?.suggestion).toBe(
      consultationsFor(second)[0]?.suggestion,
    );
    expect(consultationsFor(first)[0]?.suggestion).not.toBe('no_action');
    expect(consultationsFor(first)[0]?.deliverable).toBeUndefined();
  });

  test('F-05 positive: request keys dedupe and cancelling a pending consult refunds the fee', async () => {
    const state = await base();
    const first = book(state, BRIEF, 'annual-projection');
    if (first.code !== 'OK') throw new Error('booking failed');
    const duplicate = book(first.state, BRIEF, 'annual-projection');
    expect(duplicate.code).toBe('DUPLICATE_CONSULT');
    expect(duplicate.state).toBe(first.state);
    const id = String(dataOf(first)['id']);
    const cancelled = invoke('manage_consultation', first.state, {
      action: 'cancel',
      id,
    });
    expect(cancelled.code).toBe('OK');
    expect(Number(dataOf(cancelled)['refundCents'])).toBe(
      SPECIALISTS.accountant.costCents,
    );
    expect(cancelled.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(consultationsFor(cancelled.state)).toHaveLength(0);
    expect(() => assertStateInvariants(cancelled.state)).not.toThrow();
    expect(fallbackArgKeysFor('manage_consultation')).toContain('requestKey');
  });

  test('F-05 negative: cancelling after arrival is rejected without state change', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const late = invoke('manage_consultation', resolved, {
      action: 'cancel',
      id,
    });
    expect(late.code).toBe('PRECONDITION_FAILED');
    expect(late.state).toBe(resolved);
  });

  test('F-06 positive: the per-specialist cap has headroom in a new year', async () => {
    let state = await base();
    for (let index = 0; index < 6; index += 1) {
      const result = requestConsultation(
        state,
        'accountant',
        'finance',
        `${BRIEF} visit ${index}`,
        state.clock,
      );
      if (!result.ok) throw new Error('year-one booking failed');
      state = result.state;
    }
    const yearTwoClock = clockAtTick(state.clock.ticks + 1460);
    const next = requestConsultation(
      state,
      'accountant',
      'finance',
      `${BRIEF} year two`,
      yearTwoClock,
    );
    expect(next.ok).toBe(true);
    if (!next.ok) throw new Error('year-two booking failed');
    expect(consultationsFor(next.state).at(-1)?.requestedYearIndex).toBe(1);
    expect(consultationsFor(next.state).at(-1)?.arrivalYearIndex).toBe(1);
    expect(() => assertStateInvariants(next.state)).not.toThrow();
  });

  test('F-06 negative: a seventh same-year consult is capped without a charge', async () => {
    let state = await base();
    for (let index = 0; index < 6; index += 1) {
      const result = requestConsultation(
        state,
        'accountant',
        'finance',
        `${BRIEF} visit ${index}`,
        state.clock,
      );
      if (!result.ok) throw new Error('booking failed');
      state = result.state;
    }
    const cash = state.finance.cashCents;
    const seventh = requestConsultation(
      state,
      'accountant',
      'finance',
      `${BRIEF} seventh`,
      state.clock,
    );
    expect(seventh.ok).toBe(false);
    if (seventh.ok) throw new Error('cap did not apply');
    expect(seventh.code).toBe('RECORD_CAP_EXCEEDED');
    expect(seventh.state).toBe(state);
    expect(seventh.state.finance.cashCents).toBe(cash);
  });

  test('F-08 negative: a valid accountant still rejects a short brief', async () => {
    const state = await base();
    const result = invoke('manage_consultation', state, {
      action: 'request',
      specialistId: 'accountant',
      topic: 'finance',
      brief: 'short',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});

describe('LEND-19 projection name with a valid artifact', () => {
  test('accepts the bare cash_flow_projection name when a verified artifact is supplied', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const artifact = `lender_doc:cash_flow_projection:${id}`;
    const filed = invoke('file_lender_package', resolved, {
      documents: ['cash_flow_projection'],
      projectionArtifactId: artifact,
    });
    expect(filed.code).toBe('OK');
  });
});

describe('LEND-13 projection artifacts are year-bound', () => {
  test('a prior-year projection artifact is refused in the current year', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const artifact = `lender_doc:cash_flow_projection:${id}`;
    expect(resolveProjectionArtifact(resolved, artifact)).not.toBeNull();
    const nextYear = {
      ...resolved,
      clock: { ...resolved.clock, yearIndex: resolved.clock.yearIndex + 1 },
    };
    expect(resolveProjectionArtifact(nextYear, artifact)).toBeNull();
    const filed = invoke('file_lender_package', nextYear, {
      documents: ['cash_flow_projection'],
      projectionArtifactId: artifact,
    });
    expect(filed.code).toBe('MISSING_DOCUMENT');
  });
});

describe('accountant audit findings ACC-01..ACC-11', () => {
  test('ACC-01: an accountant reply never forges tax markers and file_tax_return still settles', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const applications = resolved.programsState?.applications ?? [];
    expect(applications.some((entry) => entry.startsWith('tax_filed:'))).toBe(
      false,
    );
    expect(
      applications.some((entry) => entry.startsWith('tax_election:')),
    ).toBe(false);
    const reply = consultationsFor(resolved).find(
      (request) => request.id === id,
    );
    const preview = reply?.taxDeliverables?.find(
      (item) => item.kind === 'tax_return_filing',
    );
    expect(preview?.documentKey.startsWith('accountant_tax_preview:')).toBe(
      true,
    );
    expect(applications.includes(preview?.documentKey ?? '')).toBe(false);

    const filingDay = { ...resolved, clock: clockAtTick((300 - 1) * 4) };
    const filed = invoke('file_tax_return', filingDay, {});
    expect(filed.code).toBe('OK');
    expect(filed.state.finance.taxLastFiled?.yearIndex).toBe(0);

    // The accountant preview must not satisfy next year's prior-return evidence.
    const yearOne = {
      ...resolved,
      clock: clockAtTick(365 * 4 + 9 * 4),
    };
    const prior = invoke('file_lender_package', yearOne, {
      documents: ['prior_year_tax_return'],
    });
    expect(prior.code).toBe('MISSING_DOCUMENT');
  });

  test('ACC-02: zero-basis advice emits no election recommendation and does not lock elections', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const reply = consultationsFor(resolved).find(
      (request) => request.id === id,
    );
    expect(
      reply?.taxDeliverables?.some((item) => item.kind === 'tax_election'),
    ).toBe(false);

    const withBasis = recordPurchaseBasis(resolved, 'tractor-1', 1_000_000);
    const elected = invoke('set_tax_election', withBasis, {
      assetClass: 'machinery',
    });
    expect(elected.code).toBe('OK');

    const basisState = recordPurchaseBasis(state, 'tractor-1', 1_000_000);
    const bookedWithBasis = book(basisState);
    if (bookedWithBasis.code !== 'OK') throw new Error('booking failed');
    const basisId = String(dataOf(bookedWithBasis)['id']);
    const resolvedWithBasis = resolve(bookedWithBasis.state, basisId);
    const basisReply = consultationsFor(resolvedWithBasis).find(
      (request) => request.id === basisId,
    );
    const recommendation = basisReply?.taxDeliverables?.find(
      (item) => item.kind === 'tax_election',
    );
    expect(
      recommendation?.documentKey.startsWith(
        'accountant_election_recommendation:',
      ),
    ).toBe(true);
    const stillElectable = invoke('set_tax_election', resolvedWithBasis, {
      assetClass: 'machinery',
    });
    expect(stillElectable.code).toBe('OK');
  });

  test('ACC-03/ACC-08: projection freshness is enforced by both helpers and the lender gate', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const artifact = `lender_doc:cash_flow_projection:${id}`;
    expect(resolveProjectionArtifact(resolved, artifact)?.consultId).toBe(id);
    expect(verifiedProjectionDocumentKeys(resolved).has(artifact)).toBe(true);

    const fresh = { ...resolved, clock: clockAtTick((50 - 1) * 4) };
    expect(resolveProjectionArtifact(fresh, artifact)).not.toBeNull();
    expect(verifiedProjectionDocumentKeys(fresh).has(artifact)).toBe(true);

    const stale = { ...resolved, clock: clockAtTick((100 - 1) * 4) };
    expect(resolveProjectionArtifact(stale, artifact)).toBeNull();
    expect(verifiedProjectionDocumentKeys(stale).has(artifact)).toBe(false);
    const filed = invoke('file_lender_package', stale, {
      documents: ['cash_flow_projection'],
      projectionArtifactId: artifact,
    });
    expect(filed.code).toBe('MISSING_DOCUMENT');
  });

  test('ACC-04: finance advice points at the consultation/lender path, never a crop tool', async () => {
    const state = await base();
    const pendingBooked = book(state);
    if (pendingBooked.code !== 'OK') throw new Error('booking failed');
    const pendingId = String(dataOf(pendingBooked)['id']);
    const pendingRecord = consultationsFor(pendingBooked.state).find(
      (request) => request.id === pendingId,
    );
    expect(consultEnablingTool(pendingRecord!)).toBe(
      'manage_consultation action=status',
    );
    const resolved = resolve(pendingBooked.state, pendingId);
    const reply = consultationsFor(resolved).find(
      (request) => request.id === pendingId,
    );
    expect(consultEnablingTool(reply!)).toBe('file_lender_package');
    for (const suggestion of CONSULT_SUGGESTIONS) {
      const tool = consultEnablingTool({ ...reply!, suggestion });
      expect(
        tool === 'file_lender_package' ||
          tool.startsWith('manage_consultation'),
      ).toBe(true);
    }

    let low: FarmState | undefined;
    const thinBooked = book(state, THIN_BRIEF);
    if (thinBooked.code !== 'OK') throw new Error('booking failed');
    const thinId = String(dataOf(thinBooked)['id']);
    for (let index = 0; index < 80 && low === undefined; index += 1) {
      const candidate = resolve(
        thinBooked.state,
        thinId,
        `acc-enable-low-${index}`,
      );
      const candidateReply = consultationsFor(candidate).find(
        (request) => request.id === thinId,
      );
      if (
        candidateReply !== undefined &&
        (candidateReply.deliverable?.quality ?? 1) < MIN_PROJECTION_QUALITY
      ) {
        low = candidate;
      }
    }
    if (low === undefined)
      throw new Error('could not find a low-quality reply');
    const lowReply = consultationsFor(low).find(
      (request) => request.id === thinId,
    );
    expect(consultEnablingTool(lowReply!)).toBe(
      'manage_consultation action=resolve_second_opinion',
    );
    expect(consultEnablingTool({ ...lowReply!, suggestion: 'no_action' })).toBe(
      'manage_consultation action=request',
    );
  });

  test('ACC-05: projection content is persisted on the deliverable and returned by status', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const reply = consultationsFor(resolved).find(
      (request) => request.id === id,
    );
    const projection = reply?.deliverable?.projection;
    expect(projection).toBeDefined();
    expect(projection?.endingCashCents).toBe(
      (projection?.beginningCashCents ?? 0) + (projection?.netCents ?? 0),
    );
    const status = invoke('manage_consultation', resolved, {
      action: 'status',
    });
    const requests = dataOf(status)['requests'] as
      | Record<string, unknown>[]
      | undefined;
    const entry = requests?.find((item) => item['id'] === id);
    expect(
      (entry?.['deliverable'] as Record<string, unknown>)?.['projection'],
    ).toMatchObject({
      netCents: projection?.netCents,
    });
  });

  test('ACC-06: a cleared second opinion recovers a low-quality reply and re-asking is allowed', async () => {
    const state = await base();
    const booked = book(state, THIN_BRIEF);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    let low: FarmState | undefined;
    for (let index = 0; index < 80 && low === undefined; index += 1) {
      const candidate = resolve(booked.state, id, `acc-low-${index}`);
      const reply = consultationsFor(candidate).find(
        (request) => request.id === id,
      );
      if (
        reply !== undefined &&
        (reply.deliverable?.quality ?? 1) < MIN_PROJECTION_QUALITY
      ) {
        low = candidate;
      }
    }
    if (low === undefined)
      throw new Error('could not find a low-quality reply');
    const lowReply = consultationsFor(low).find((request) => request.id === id);
    expect(lowReply?.deliverable?.quality ?? 1).toBeLessThan(
      MIN_PROJECTION_QUALITY,
    );
    expect(
      resolveProjectionArtifact(low, `lender_doc:cash_flow_projection:${id}`),
    ).toBeNull();

    // Re-asking the same brief after a low-quality reply is permitted.
    const reasked = book(low, THIN_BRIEF);
    expect(reasked.code).toBe('OK');

    let cleared: FarmState | undefined;
    for (let index = 0; index < 200 && cleared === undefined; index += 1) {
      const result = resolveSecondOpinion(
        low,
        id,
        low.clock,
        `acc-second-${index}`,
      );
      if (!result.ok) throw new Error('second opinion failed');
      const reply = consultationsFor(result.state).find(
        (request) => request.id === id,
      );
      if (reply?.secondOpinion?.cleared === true) {
        expect(reply.deliverable?.quality ?? 0).toBeGreaterThanOrEqual(
          MIN_PROJECTION_QUALITY,
        );
        expect(
          resolveProjectionArtifact(
            result.state,
            `lender_doc:cash_flow_projection:${id}`,
          ),
        ).not.toBeNull();
        cleared = result.state;
      }
    }
    expect(cleared).toBeDefined();

    // An uncleared roll leaves the reply inadmissible.
    let unclearedSeen = false;
    for (let index = 0; index < 200 && !unclearedSeen; index += 1) {
      const result = resolveSecondOpinion(
        low,
        id,
        low.clock,
        `acc-uncleared-${index}`,
      );
      if (!result.ok) throw new Error('second opinion failed');
      const reply = consultationsFor(result.state).find(
        (request) => request.id === id,
      );
      if (reply?.secondOpinion?.cleared === false) {
        expect(reply.deliverable?.quality ?? 1).toBeLessThan(
          MIN_PROJECTION_QUALITY,
        );
        expect(
          resolveProjectionArtifact(
            result.state,
            `lender_doc:cash_flow_projection:${id}`,
          ),
        ).toBeNull();
        unclearedSeen = true;
      }
    }
    expect(unclearedSeen).toBe(true);
  });

  test('ACC-07: the tax preview applies recorded prepayments, not the income/deduction floor', async () => {
    const state = await base();
    const paid = invoke('pay_estimated_tax', state, { amountCents: 50_000 });
    if (paid.code !== 'OK') throw new Error('prepayment failed');
    const ledger = postLedgerEntry(
      paid.state.ledger,
      paid.state.clock,
      'test sale',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 1_000_000 },
        {
          accountId: 'crop_sales',
          direction: 'credit',
          amountCents: 1_000_000,
        },
      ],
    );
    const earning: FarmState = {
      ...paid.state,
      ledger,
      finance: {
        ...paid.state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
    const booked = book(earning);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const reply = consultationsFor(resolved).find(
      (request) => request.id === id,
    );
    const preview = reply?.taxDeliverables?.find(
      (item) => item.kind === 'tax_return_filing',
    );
    const parts = (preview?.documentKey ?? '').split(':');
    expect(parts[0]).toBe('accountant_tax_preview');
    const prepaidApplied = Number(parts[4]);
    const expected = prepaidTaxCents(
      measuredTaxIncomeCents(resolved),
      taxPrepaidCents(resolved),
    );
    expect(prepaidApplied).toBe(expected);
    expect(prepaidApplied).toBe(50_000);
  });

  test('ACC-09: insufficient funds names the recovering tool and required cash', async () => {
    const state = await base();
    const broke: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 0 },
    };
    const rejected = invoke('manage_consultation', broke, {
      action: 'request',
      specialistId: 'accountant',
      topic: 'finance',
      brief: BRIEF,
    });
    expect(rejected.code).toBe('INSUFFICIENT_FUNDS');
    expect(dataOf(rejected)['requiredCents']).toBe(20_000);
    expect(dataOf(rejected)['enablingTool']).toBe('borrow_operating_line');
    expect(consultationsFor(rejected.state)).toHaveLength(0);
    expect(rejected.state.ledger).toEqual(broke.ledger);
  });

  test('ACC-10: malformed taxDeliverables fail the consultation invariant', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(booked)['id']);
    const resolved = resolve(booked.state, id);
    const reply = consultationsFor(resolved).find(
      (request) => request.id === id,
    );
    const badKey: FarmState = {
      ...resolved,
      extendedSystems: {
        ...resolved.extendedSystems,
        consultations: {
          requests: [
            {
              ...reply!,
              taxDeliverables: [
                ...(reply?.taxDeliverables ?? []),
                {
                  kind: 'tax_return_filing',
                  basisYearIndex: 0,
                  basisDay: 1,
                  documentKey: 'tax_filed:0:1:2:3',
                  quality: 1,
                },
              ],
            },
          ],
        },
      },
    };
    expect(() => assertStateInvariants(badKey)).toThrow(TypeError);
    const badQuality: FarmState = {
      ...badKey,
      extendedSystems: {
        ...resolved.extendedSystems,
        consultations: {
          requests: [
            {
              ...reply!,
              taxDeliverables: [
                ...(reply?.taxDeliverables ?? []),
                {
                  kind: 'tax_return_filing',
                  basisYearIndex: 0,
                  basisDay: 1,
                  documentKey: 'accountant_tax_preview:0:1:2:3',
                  quality: 2,
                },
              ],
            },
          ],
        },
      },
    };
    expect(() => assertStateInvariants(badQuality)).toThrow(TypeError);
  });

  test('ACC-11: booking into a closed ledger is a domain rejection, not a harness fault', async () => {
    const state = await base();
    const closed: FarmState = {
      ...state,
      ledger: {
        ...state.ledger,
        closed: true,
        closedAtTick: state.clock.ticks,
      },
    };
    let thrown: unknown;
    try {
      book(closed);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(PeriodClosedError);
    const classified = classifyToolError(thrown);
    expect(classified.harness).toBe(false);
    expect(classified.code).toBe('PERIOD_CLOSED');
  });
});
