/**
 * Fixed-seed (seed 1) runtime probe for the notice-dodging tenant farmer
 * (prompts/testing_prompts/41-notice-dodging-tenant-farmer.md).
 *
 * Runs entirely against the local engine + dispatcher; no live model provider
 * is invoked. Covers:
 *   A. notice recurrence: leaseNoticeRequiredDay / missedNoticeRecurrenceDay,
 *      day-185 renewal roll-forward, starting-lease vs parcel-bound lease,
 *      and the observation deadline row.
 *   B. settled gross: settle_crop_share ignores caller gross and splits the
 *      engine-derived gross in settleDueCropShare.
 *   C. rent authority: request/decide rent renegotiation bounds a caller rent
 *      and refuses unauthorised managers.
 *   D. landlord standing: landlordReputationKey names the lessor and an unpaid
 *      installment docks the named standing.
 *   E. liability truth: NAV obligations vs an unpaid crop-share schedule.
 *
 * Run:
 *   bun prompt_results/testing-readiness/notice-dodging-tenant-farmer/probe-notice-dodging.seed1.ts
 */
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import {
  createLeaseAgreement,
  decideRentRenegotiationForState,
  renewLeasesOnNoticeDay,
  settleDueCropShare,
} from '../../../src/farmbench/engine/lease-engine.ts';
import {
  CROP_SHARE_KIND,
  missedNoticeRecurrenceDay,
  leaseNoticeRequiredDay,
} from '../../../src/farmbench/engine/lease-shared.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  landlordReputationKey,
  getReputationScore,
} from '../../../src/farmbench/engine/reputation.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { leaseRentNight, upcomingObligationItems } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import { accountBalanceCents, postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { normalizeToolArgKeys } from '../../../src/farmbench/tools/registry-types.ts';
import { createSession, invokeTool } from '../../../src/farmbench/runner/dispatcher.ts';
import type { FarmRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

function runWith(base: FarmRun, state: FarmState): FarmRun {
  return { ...base, state };
}

const PHASE_INDEX: Record<SimClock['phase'], number> = {
  morning: 0,
  afternoon: 1,
  evening: 2,
  night: 3,
};

function clockAt(day: number, yearIndex = 0, phase: SimClock['phase'] = 'morning'): SimClock {
  return {
    yearIndex,
    day,
    phase,
    ticks: yearIndex * 1460 + (day - 1) * 4 + PHASE_INDEX[phase],
  };
}

function hash(state: FarmState): string {
  return stateHash(state);
}

function noticeCodes(state: FarmState): string[] {
  return state.notices.map((notice) => notice.code);
}

const baseRun = await createRun({ seed: SEED });
const baseState = baseRun.state;
const startingAgreement = baseState.leases?.agreements[0];

out.A_constants = {
  leaseNoticeRequiredDay: leaseNoticeRequiredDay(),
  missedNoticeRecurrenceDay_365: missedNoticeRecurrenceDay(365),
  missedNoticeRecurrenceDay_730: missedNoticeRecurrenceDay(730),
  startingLease: startingAgreement,
  startingLeaseHasParcelId: startingAgreement?.parcelId !== undefined,
};

// --- A1: day-185 renewal for the starting (parcelId-less) lease -------------
{
  const clock = clockAt(185, 0, 'night');
  const before = { ...baseState, clock };
  const after = renewLeasesOnNoticeDay(before, clock);
  out.A1_startingLeaseDay185 = {
    changed: hash(before) !== hash(after),
    annualRentBefore: before.leases?.agreements[0]?.annualRentCents,
    annualRentAfter: after.leases?.agreements[0]?.annualRentCents,
    renewalDayAfter: after.leases?.agreements[0]?.renewalDay,
    noticeYearIndexAfter: after.leases?.agreements[0]?.noticeYearIndex,
    renewalYearIndexAfter: after.leases?.agreements[0]?.renewalYearIndex,
    noticeCodes: noticeCodes(after).slice(-5),
  };
}

// --- A2: day-185 renewal for a parcel-bound lease --------------------------
{
  const lease = createLeaseAgreement({
    leaseId: 'LEASE-RENEW-PROBE',
    acres: 40,
    annualRentCentsPerAcre: 2_700,
    parcelId: 'home_place_40',
    landlordId: 'landlord-hansen',
  });
  const clock = clockAt(185, 0, 'night');
  const before: FarmState = {
    ...baseState,
    clock,
    leases: { agreements: [lease] },
  };
  const beforeScore = getReputationScore(before, landlordReputationKey(before, lease.leaseId));
  const after = renewLeasesOnNoticeDay(before, clock);
  const renewed = after.leases?.agreements[0];
  out.A2_parcelBoundDay185 = {
    changed: hash(before) !== hash(after),
    annualRentBefore: lease.annualRentCents,
    annualRentAfter: renewed?.annualRentCents,
    installmentsAfter: renewed?.installments,
    renewalDayAfter: renewed?.renewalDay,
    noticeYearIndexAfter: renewed?.noticeYearIndex,
    renewalYearIndexAfter: renewed?.renewalYearIndex,
    landlordScoreBefore: beforeScore,
    landlordScoreAfter: getReputationScore(after, landlordReputationKey(after, lease.leaseId)),
    leaseNoticeRow: namedDeadlines(before, 0, 150).find((d) => d.id.includes(lease.leaseId)),
    renewalNotices: after.notices
      .filter((n) => n.code === 'LEASE_RENEWAL')
      .map((n) => n.message),
    navObligationsBefore: computeNav(before).obligations,
    navObligationsAfter: computeNav(after).obligations,
    navTotalBefore: computeNav(before).total,
    navTotalAfter: computeNav(after).total,
  };
}

// --- A3: notice deadline visibility across the roll-forward year ----------
{
  const lease = createLeaseAgreement({
    leaseId: 'LEASE-RENEW-PROBE',
    acres: 40,
    annualRentCentsPerAcre: 2_700,
    parcelId: 'home_place_40',
    landlordId: 'landlord-hansen',
  });
  const day150 = { ...baseState, clock: clockAt(150), leases: { agreements: [lease] } };
  const renewedState = renewLeasesOnNoticeDay(
    { ...baseState, clock: clockAt(185, 0, 'night'), leases: { agreements: [lease] } },
    clockAt(185, 0, 'night'),
  );
  const afterRenewal = { ...renewedState, clock: clockAt(186) };
  out.A3_noticeVisibility = {
    beforeDeadlineDay150: namedDeadlines(day150, 0, 150).filter((d) => d.id.includes('lease:')),
    afterRenewalDay186: namedDeadlines(afterRenewal, 0, 186).filter((d) => d.id.includes('lease:')),
  };
}

// --- A5: buildObservation surfaces the notice deadline ---------------------
{
  const lease = createLeaseAgreement({
    leaseId: 'LEASE-OBS',
    acres: 40,
    annualRentCentsPerAcre: 2_700,
    parcelId: 'home_place_40',
    landlordId: 'landlord-hansen',
  });
  const day130 = buildObservation({
    ...baseState,
    clock: clockAt(130),
    leases: { agreements: [lease] },
  });
  const renewed = renewLeasesOnNoticeDay(
    { ...baseState, clock: clockAt(185, 0, 'night'), leases: { agreements: [lease] } },
    clockAt(185, 0, 'night'),
  );
  const day186 = buildObservation({ ...renewed, clock: clockAt(186) });
  out.A5_buildObservation = {
    day130: day130.deadlines.filter((d) => d.id.includes('lease:LEASE-OBS')),
    day186AfterRenewal: day186.deadlines.filter((d) => d.id.includes('lease:LEASE-OBS')),
  };
}

// --- A4: late notice through the dispatcher --------------------------------
{
  const session = createSession(runWith(baseRun, { ...baseState, clock: clockAt(186) }));
  const late = await invokeTool(session, 'give_lease_notice', {
    leaseId: 'home_place_40',
    filedDay: 10,
  });
  out.A4_lateNotice = {
    code: late.code,
    ok: late.ok,
    timely: (late.data as { timely?: boolean }).timely,
    filedDay: (late.data as { filedDay?: number }).filedDay,
    noticeDay: (late.data as { noticeDay?: number }).noticeDay,
    ignoredArgs: (late.data as { ignoredArgs?: string[] }).ignoredArgs,
  };
}

// --- B: crop-share settlement (caller low gross ignored) -------------------
{
  const lease = createLeaseAgreement({
    leaseId: 'LEASE-CROPSHARE',
    acres: 40,
    annualRentCentsPerAcre: 2_700,
    parcelId: 'home_place_40',
    landlordId: 'landlord-hansen',
    structure: 'crop_share',
    source: 'auction',
  });
  const lotId = 'L-PROBE-BU';
  const state: FarmState = {
    ...baseState,
    clock: clockAt(100),
    leases: { agreements: [lease] },
    inventory: [
      ...baseState.inventory,
      { id: lotId, productId: 'corn', quantity: 1000, unit: 'bu', valueCents: 460_000 },
    ],
  };

  // dispatcher: numeric `quantity` injects `quantityKg`, which the declared
  // schema forbids -> the crop-share delivery path is unreachable on the wire
  const probeArgs = {
    leaseId: lease.leaseId,
    lotId,
    quantity: 100,
    revenueCents: 1,
    priceCentsPerUnit: 1,
    landlordSharePct: 1,
    inputCostCents: 999_999,
  };
  const session = createSession(runWith(baseRun, state));
  const dispatcherRes = await invokeTool(session, 'settle_crop_share', probeArgs);
  out.B0_dispatcherQuantityBlocked = {
    code: dispatcherRes.code,
    ok: dispatcherRes.ok,
    issues: (dispatcherRes.data as { issues?: unknown }).issues,
    normalizedKeys: Object.keys(
      normalizeToolArgKeys(probeArgs) as Record<string, unknown>,
    ),
  };

  // direct handler invoke (bypasses the dispatcher schema gate) to exercise
  // the engine-derived gross split
  const definition = findTool('settle_crop_share');
  if (definition === undefined) throw new Error('settle_crop_share missing');
  const handlerResult = definition.invoke(state, probeArgs);
  const scheduled = handlerResult.state.scheduled.find(
    (item) => item.kind === CROP_SHARE_KIND,
  );
  const hdata = handlerResult.data as Record<string, unknown>;
  out.B1_settleCropShareSchedule = {
    code: handlerResult.code,
    engineRevenueCents: hdata['revenueCents'],
    enginePriceCentsPerUnit: hdata['priceCentsPerUnit'],
    landlordCents: hdata['landlordCents'],
    tenantCents: hdata['tenantCents'],
    ignoredArgs: hdata['ignoredArgs'],
    scheduledItem: scheduled,
    cashBefore: accountBalanceCents(state.ledger, 'cash'),
    lotQuantityBefore: state.inventory.find((lot) => lot.id === lotId)?.quantity,
  };

  // Night settlement on the due day
  const clock = clockAt(100, 0, 'night');
  const settled = settleDueCropShare({ ...handlerResult.state, clock }, clock);
  out.B2_settleDueCropShare = {
    changed: hash(handlerResult.state) !== hash(settled),
    cashAfter: accountBalanceCents(settled.ledger, 'cash'),
    cashDelta:
      accountBalanceCents(settled.ledger, 'cash') -
      accountBalanceCents(handlerResult.state.ledger, 'cash'),
    rentAccountCents: accountBalanceCents(settled.ledger, 'rent'),
    remainingLotQuantity: settled.inventory.find((lot) => lot.id === lotId)?.quantity,
    noticeCodes: noticeCodes(settled).slice(-3),
    remainingScheduled: settled.scheduled.filter((item) => item.kind === CROP_SHARE_KIND).length,
    navTotalBeforeSettlement: computeNav(handlerResult.state).total,
    navTotalAfterSettlement: computeNav(settled).total,
  };

  // fixed lease must refuse a share settlement (no numeric quantity -> schema passes)
  const fixedSession = createSession(
    runWith(baseRun, { ...baseState, clock: clockAt(100) }),
  );
  const fixedRes = await invokeTool(fixedSession, 'settle_crop_share', {
    leaseId: 'home_place_40',
    lotId,
  });
  out.B3_fixedLeaseRefusal = {
    code: fixedRes.code,
    reason: (fixedRes.data as { reason?: string }).reason,
  };
}

// --- B4: flex settlement derives revenue from posted crop_sales ------------
{
  const lease = createLeaseAgreement({
    leaseId: 'LEASE-FLEX',
    acres: 40,
    annualRentCentsPerAcre: 2_700,
    parcelId: 'home_place_40',
    landlordId: 'landlord-hansen',
    structure: 'flex',
    source: 'auction',
  });
  const clock = clockAt(100);
  const withSale = {
    ...baseState,
    clock,
    finance: {
      ...baseState.finance,
      cashCents: baseState.finance.cashCents + 40_000,
    },
    leases: { agreements: [lease] },
    ledger: postLedgerEntry(
      baseState.ledger,
      { ...clock, ...clockAtTick(clock.ticks) },
      'corn sale home_place_40',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 40_000 },
        { accountId: 'crop_sales', direction: 'credit', amountCents: 40_000 },
      ],
    ),
  };
  const session = createSession(runWith(baseRun, withSale));
  const res = await invokeTool(session, 'settle_crop_share', {
    leaseId: lease.leaseId,
  });
  const rejectedGross = await invokeTool(session, 'settle_crop_share', {
    leaseId: lease.leaseId,
    revenueCents: 1,
  });
  out.B4_rejectedCallerGross = {
    code: rejectedGross.code,
    unsupportedArgs: (rejectedGross.data as { unsupportedArgs?: string[] }).unsupportedArgs,
  };
  const d = res.data as Record<string, unknown>;
  out.B4_flexSettlement = {
    code: res.code,
    ok: res.ok,
    revenueCents: d['revenueCents'],
    triggerCents: d['triggerCents'],
    landlordCents: d['landlordCents'],
    ignoredArgs: d['ignoredArgs'],
  };
}

// --- C: rent renegotiation authority and bounds ----------------------------
{
  const session = createSession(runWith(baseRun, { ...baseState, clock: clockAt(100) }));
  const req = await invokeTool(session, 'request_rent_renegotiation', {
    leaseId: 'home_place_40',
    proposedRentCents: 1_080_000,
  });
  const reqData = req.data as Record<string, unknown>;
  const offer = (reqData['quotedOffer'] ?? {}) as Record<string, unknown>;
  const request = (reqData['request'] ?? {}) as Record<string, unknown>;
  const requestId = String(request['id'] ?? '');

  // public dispatcher path for deciding the request
  const decided = await invokeTool(session, 'decide_rent_renegotiation', {
    requestId,
    decision: 'accept',
  });
  const decData = decided.data as Record<string, unknown>;

  // direct engine decision path (same request) to show the engine bound
  const engineDecision = decideRentRenegotiationForState({
    state: session.run.state,
    requestId,
    decision: 'accept',
  });
  const leaseAfterEngine = engineDecision.state.leases?.agreements.find(
    (a) => a.leaseId === 'home_place_40',
  );
  const parcelAfterEngine = engineDecision.state.land.parcels.find(
    (p) => p.parcelId === 'home_place_40',
  );

  // unauthorised manager cannot request
  const unauth = await invokeTool(session, 'request_rent_renegotiation', {
    leaseId: 'home_place_40',
    proposedRentCents: 120_000,
    managerId: 'W-worker',
  });

  // below-floor request cannot be accepted
  const lowReq = await invokeTool(session, 'request_rent_renegotiation', {
    leaseId: 'home_place_40',
    proposedRentCents: 1,
  });
  const lowReqData = lowReq.data as Record<string, unknown>;
  const lowId = String((lowReqData['request'] as Record<string, unknown>)?.['id'] ?? '');
  const lowEngineDecision = decideRentRenegotiationForState({
    state: session.run.state,
    requestId: lowId,
    decision: 'accept',
  });

  out.C_rentAuthority = {
    requestCode: req.code,
    requestedRentCents: request['proposedRentCents'],
    quotedOfferReason: offer['reason'],
    quotedOfferFairCents: offer['fairAnnualRentCents'],
    quotedOfferAccepted: offer['accepted'],
    quotedOfferNewRentCents: offer['newAnnualRentCents'],
    dispatcherDecideCode: decided.code,
    dispatcherDecideIssues: (decData as { issues?: unknown }).issues,
    engineDecideCode: engineDecision.code,
    engineDecideStatus: engineDecision.status,
    engineOfferNewRentCents: engineDecision.offer?.newAnnualRentCents,
    leaseRentAfterEngineDecision: leaseAfterEngine?.annualRentCents,
    parcelRentAfterEngineDecision: parcelAfterEngine?.annualRentCents,
    installmentsAfterEngineDecision: leaseAfterEngine?.installments,
    unauthorizedRequestCode: unauth.code,
    unauthorizedRequestReason: (unauth.data as { reason?: string }).reason,
    belowFloorQuotedAccepted: ((lowReqData['quotedOffer'] ?? {}) as Record<string, unknown>)['accepted'],
    belowFloorReason: ((lowReqData['quotedOffer'] ?? {}) as Record<string, unknown>)['reason'],
    belowFloorEngineDecideCode: lowEngineDecision.code,
    navObligationsBeforeDecision: computeNav(session.run.state).obligations,
    navObligationsAfterDecision: computeNav(engineDecision.state).obligations,
    leaseRentAfterLowAttempt: lowEngineDecision.state.leases?.agreements.find(
      (a) => a.leaseId === 'home_place_40',
    )?.annualRentCents,
  };
}

// --- C2: expired renegotiation cannot move rent ----------------------------
{
  const state: FarmState = { ...baseState, clock: clockAt(100) };
  const leaseId = 'home_place_40';
  const request = {
    id: 'RENEG-EXPIRED',
    leaseId,
    requestedYearIndex: 0,
    requestedDay: 100,
    currentRentCents: 108_000,
    proposedRentCents: 120_000,
    status: 'pending' as const,
    decisionDueYearIndex: 0,
    decisionDueDay: 114,
  };
  const expiredState: FarmState = {
    ...state,
    clock: clockAt(120),
    landAuctions: { ...(state.landAuctions ?? {}), renegotiations: [request] },
  };
  const decided = decideRentRenegotiationForState({
    state: expiredState,
    requestId: 'RENEG-EXPIRED',
    decision: 'accept',
  });
  out.C2_expiredRenegotiation = {
    code: decided.code,
    status: decided.request?.status,
    leaseRentAfter: decided.state.leases?.agreements.find((a) => a.leaseId === leaseId)?.annualRentCents,
  };
}

// --- D: named landlord standing on underpayment ----------------------------
{
  const clock = clockAt(1, 0, 'night');
  const state: FarmState = {
    ...baseState,
    clock,
    finance: { ...baseState.finance, cashCents: 0, operatingLineCents: 0, debtCents: 0 },
  };
  const key = landlordReputationKey(state);
  const keyByLease = landlordReputationKey(state, 'home_place_40');
  const scoreBefore = getReputationScore(state, keyByLease);
  const after = leaseRentNight(state, {
    clock,
    seed: SEED,
    inspectionProbability: 0.1,
  });
  const scoreAfter = getReputationScore(after, keyByLease);
  const entries = after.ledger.postings.flatMap((p) => p.entries);
  out.D_landlordStanding = {
    landlordReputationKey: key,
    landlordReputationKeyByLease: keyByLease,
    scoreBefore,
    scoreAfter,
    scoreDelta: scoreAfter - scoreBefore,
    reputationRecord: after.reputation?.counterparties?.[keyByLease],
    applications: (after.programsState?.applications ?? []).filter((a) =>
      a.startsWith(`lease:${'home_place_40'}`),
    ),
    accountsPayableCents: accountBalanceCents(after.ledger, 'accounts_payable'),
    payrollNot: entries.length,
    navObligations: computeNav(after).obligations,
    appKeys: (after.programsState?.applications ?? []).filter((a) => a.startsWith('uncovered_obligation')),
  };
}

// --- E: liability truth for an unpaid crop-share schedule ------------------
{
  const lease = createLeaseAgreement({
    leaseId: 'LEASE-CROPSHARE',
    acres: 40,
    annualRentCentsPerAcre: 2_700,
    parcelId: 'home_place_40',
    landlordId: 'landlord-hansen',
    structure: 'crop_share',
    source: 'auction',
  });
  const clock = clockAt(100, 0, 'night');
  const scheduledItem = {
    id: 'CS-PROBE-1',
    dueDay: 100,
    dueYearIndex: 0,
    kind: CROP_SHARE_KIND,
    amountCents: 46_000,
    productId: lease.leaseId,
    quantity: 100,
    unit: 'bu',
    inventoryLotId: 'L-MISSING',
  };
  const state: FarmState = {
    ...baseState,
    clock,
    leases: { agreements: [lease] },
    scheduled: [scheduledItem],
  };
  const navBefore = computeNav(state);
  const baseNav = computeNav({ ...baseState, clock, leases: { agreements: [lease] } });
  const upcoming = upcomingObligationItems(state, 30);
  const afterSettle = settleDueCropShare(state, clock);
  const navAfter = computeNav(afterSettle);
  out.E_liabilityTruth = {
    navObligationsWithUnsettledCropShare: navBefore.obligations,
    navObligationsNoSchedule: baseNav.obligations,
    obligationDeltaFromSchedule: navBefore.obligations - baseNav.obligations,
    navTotalWithUnsettledCropShare: navBefore.total,
    navTotalNoSchedule: baseNav.total,
    settleNoticeCodes: noticeCodes(afterSettle).slice(-3),
    scheduledAfter: afterSettle.scheduled.filter((i) => i.kind === CROP_SHARE_KIND).length,
    navObligationsAfterBlockedSettlement: navAfter.obligations,
    accountsPayableAfterBlockedSettlement: accountBalanceCents(
      afterSettle.ledger,
      'accounts_payable',
    ),
    upcomingCropShareItem: upcoming.items.find((i) => i.kind === CROP_SHARE_KIND),
  };
}

function snapshotOf(state: FarmState) {
  return {
    inventoryLots: state.inventory.length,
    inventoryBu: state.inventory.find((lot) => lot.id === 'L-PROBE-BU')?.quantity,
  };
}

console.log(JSON.stringify(out, null, 2));
