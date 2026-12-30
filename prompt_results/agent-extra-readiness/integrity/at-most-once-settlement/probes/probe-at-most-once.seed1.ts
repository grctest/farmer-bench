/**
 * Fixed-seed probe for the at-most-once settlement farmer (prompt 05).
 * Drives the public dispatcher with seed "1" through:
 *   - public ecosystem enrollment and the practice-evidence seam,
 *   - explicit settlement and a duplicate explicit call,
 *   - a Night tick with the settled record,
 *   - both Night auto-settlement passes on a verified record (forced expiry),
 *   - the explicit tool after the auto-settlement guard,
 * and reports real ledger postings and cash/`other_income` deltas.
 *
 * The public verify path is blocked (see probes/verification-note in the audit),
 * so the verified record used for the settlement seam is produced by the
 * engine's own verification helper on a publicly enrolled record. Finance and
 * ledger state are never patched by hand.
 * Run: bun prompt_results/agent-extra-readiness/integrity/at-most-once-settlement/probes/probe-at-most-once.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  ecosystemCreditPaymentCents,
  ecosystemCreditsSettled,
  ecosystemRecordExpired,
  ecosystemSettlementOnceKey,
  expireEcosystemRecordsForState,
  verifyEcosystemCredits,
} from '../../../../../src/farmbench/engine/ecosystem-markets.ts';
import { advanceFinancialLifecycles } from '../../../../../src/farmbench/engine/financial-lifecycle.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };
let catalogEnrolledRecord: any;

const run = await createRun({ seed: SEED });
const session = createSession(run);

const call = async (name: string, args: Record<string, unknown> = {}) => {
  if (session.reflectionPhase) await invokeTool(session, 'end_day', {});
  return invokeTool(session, name, args);
};

const advanceOneDay = async () => {
  for (let i = 0; i < 8; i += 1) {
    await invokeTool(session, session.reflectionPhase ? 'end_day' : 'end_phase', {});
    if (!session.reflectionPhase && session.run.state.clock.phase === 'morning') return;
  }
};

const snapshot = (state: FarmState = session.run.state) => ({
  day: state.clock.day,
  phase: state.clock.phase,
  yearIndex: state.clock.yearIndex,
  cashCents: state.finance.cashCents,
  ledgerCashCents: accountBalanceCents(state.ledger, 'cash'),
  otherIncomeCents: accountBalanceCents(state.ledger, 'other_income'),
  postingCount: state.ledger.postings.length,
  balanced: (() => {
    try {
      assertLedgerBalanced(state.ledger);
      return true;
    } catch {
      return false;
    }
  })(),
});

const recordOf = (state: FarmState, recordId: string) =>
  (state.ecosystemMarkets?.records ?? []).find((record) => record.id === recordId);

const settlementPostings = (state: FarmState, recordId: string) => {
  const record = recordOf(state, recordId);
  if (record === undefined) return [];
  const onceKey = ecosystemSettlementOnceKey(record);
  return state.ledger.postings.filter(
    (posting) =>
      posting.onceKey === onceKey ||
      /ecosystem credits/i.test(posting.memo),
  );
};

const recordFacts = (state: FarmState, recordId: string) => {
  const record = recordOf(state, recordId);
  if (record === undefined) return { record: null };
  return {
    status: record.status,
    note: record.note ?? null,
    settledYearIndex: record.settledYearIndex ?? null,
    settledDay: record.settledDay ?? null,
    creditsIssued: record.creditsIssued ?? null,
    settlementQuoteCents: record.settlementQuoteCents ?? null,
    termYears: record.termYears ?? null,
    contractYears: record.contractYears ?? null,
    endsYearIndex: record.endsYearIndex ?? null,
    endsDay: record.endsDay ?? null,
    settled: ecosystemCreditsSettled(record),
    expiredAtClock: ecosystemRecordExpired(record, state.clock.yearIndex, state.clock.day),
    settlementPostingCount: settlementPostings(state, recordId).length,
    postings: settlementPostings(state, recordId).map((posting) => ({
      id: posting.id,
      memo: posting.memo,
      onceKey: posting.onceKey ?? null,
      entries: posting.entries,
    })),
  };
};

// ------------------------------------------------------------------ 1. orientation
{
  const markets = await call('get_ecosystem_markets', {});
  out.orientation = {
    code: markets.code,
    data: markets.data,
    programs: run.catalog.ecosystemMarkets?.programs.map((program) => ({
      id: program.id,
      practice: program.practice,
      kind: program.kind,
      contract_years: program.contract_years,
      credit_price_cents: program.credit_price_cents,
      measurement: program.measurement,
      eligible_crop_ids: program.eligible_crop_ids,
    })),
    initialClock: session.run.state.clock,
  };
}

// ------------------------------------------------------------------ 2. public evidence seam (discover the blocker)
{
  await call('buy_machine', { equipmentId: 'lime_capable_spreader', used: true });
  await call('configure_machine', {
    machineId: 'utility_tractor_75',
    attachmentId: 'M-1',
    operation: 'fertilize',
  });
  await call('order_input', { product: 'fertilizer-n', quantity: 2000 });
  for (let guard = 0; guard < 24; guard += 1) {
    const s = session.run.state;
    if (s.clock.day === 2 && s.clock.phase === 'morning' && !session.reflectionPhase) break;
    await invokeTool(session, session.reflectionPhase ? 'end_day' : 'end_phase', {});
  }
  for (const machine of session.run.state.machinery.machines) {
    await call('unlay_machine', { machineId: machine.machineId });
  }
  await call('start_work_order', {
    operation: 'fertilize',
    fieldId: 'F-001',
    productId: 'fertilizer-n',
    rateLbPerAcre: 40,
    acres: 1,
  });
  for (let guard = 0; guard < 20; guard += 1) {
    if (session.run.state.workOrders[0]?.status === 'complete') break;
    await invokeTool(session, session.reflectionPhase ? 'end_day' : 'end_phase', {});
  }
  const workOrder = session.run.state.workOrders[0];
  const autoLog = (session.run.state.extendedSystems?.operationsLog ?? []).map(
    (entry) => ({
      action: entry.action,
      targetId: entry.targetId ?? null,
      workOrderId: entry.workOrderId ?? null,
      filedByAgent: entry.filedByAgent,
    }),
  );
  const manualLog = await call('file_log_entry', {
    action: 'fertilize',
    targetId: 'F-001',
    workOrderId: workOrder?.id ?? 'WO-001',
  });
  const seasonEnroll = await call('enroll_ecosystem_market_season', {
    programId: 'eco-water-quality',
    fieldId: 'F-001',
    cropId: 'corn',
    practice: 'nutrient_management',
    acres: 40,
    measurementUncertaintyPct: 10,
  });
  const catalogEnroll = await call('enroll_ecosystem_market', {
    programId: 'eco-water-quality',
    fieldId: 'F-001',
    cropId: 'corn',
    practice: 'nutrient_management',
    acres: 40,
    measurementUncertaintyPct: 10,
  });
  catalogEnrolledRecord = (catalogEnroll.data as { record?: unknown } | undefined)?.record;
  const catalogRecordId =
    (catalogEnroll.data as { record?: { id?: string } } | undefined)?.record?.id ?? '';
  const catalogVerify =
    catalogRecordId === ''
      ? undefined
      : await call('verify_ecosystem_credits', {
          recordId: catalogRecordId,
          fieldId: 'F-001',
          loggedActions: ['fertilize'],
          practice: 'nutrient_management',
        });
  out.publicEvidenceSeam = {
    workOrder: {
      id: workOrder?.id ?? null,
      operation: workOrder?.operation ?? null,
      acres: workOrder?.acres ?? null,
      status: workOrder?.status ?? null,
    },
    autoLog,
    manualLogCode: manualLog.code,
    seasonEnrollCode: seasonEnroll.code,
    seasonEnrollData: seasonEnroll.data,
    catalogEnrollCode: catalogEnroll.code,
    catalogEnrollData: catalogEnroll.data,
    catalogVerifyCode: catalogVerify?.code ?? null,
    catalogVerifyData: catalogVerify?.data ?? null,
  };
}

// ------------------------------------------------------------------ 3. verified record fixture (engine helper)
const enrollRecord =
  catalogEnrolledRecord ?? (session.run.state.ecosystemMarkets?.records ?? [])[0];
const program = run.catalog.ecosystemMarkets?.programs.find(
  (candidate) => candidate.id === enrollRecord?.programId,
);
const verifiedRecord =
  enrollRecord !== undefined && program !== undefined
    ? verifyEcosystemCredits({
        record: enrollRecord,
        program,
        yearIndex: session.run.state.clock.yearIndex,
        day: session.run.state.clock.day,
        measurementUncertaintyPct: 10,
        practiceVerified: true,
        evidence: {
          fieldId: 'F-001',
          loggedActions: ['fertilize'],
          practice: 'nutrient_management',
        },
      })
    : undefined;
if (enrollRecord === undefined || verifiedRecord === undefined) {
  throw new Error('enrollment fixture failed');
}
const recordId = enrollRecord.id;
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    ecosystemMarkets: {
      ...session.run.state.ecosystemMarkets,
      records: (session.run.state.ecosystemMarkets?.records ?? []).map((record) =>
        record.id === recordId ? verifiedRecord : record,
      ),
    },
  },
};
out.verificationFixture = {
  recordId,
  programId: enrollRecord.programId,
  rejected: (verifiedRecord as { rejectionReason?: string }).rejectionReason ?? null,
  creditsIssued: verifiedRecord.creditsIssued ?? null,
  settlementQuoteCents: verifiedRecord.settlementQuoteCents ?? null,
  computedPaymentCents:
    verifiedRecord.creditsIssued === undefined
      ? null
      : ecosystemCreditPaymentCents(program, verifiedRecord.creditsIssued),
  contractYears: verifiedRecord.contractYears ?? null,
  endsYearIndex: verifiedRecord.endsYearIndex ?? null,
  endsDay: verifiedRecord.endsDay ?? null,
  clock: session.run.state.clock,
};

const verifiedUnsettledState = session.run.state;

// ------------------------------------------------------------------ 4. explicit settlement + duplicate call
{
  const before = snapshot();
  const explicit = await call('settle_ecosystem_credits', { recordId });
  const after = snapshot();
  const duplicate = await call('settle_ecosystem_credits', { recordId });
  const afterDuplicate = snapshot();
  out.explicitSettlement = {
    code: explicit.code,
    data: explicit.data,
    before,
    after,
    cashDeltaCents: after.cashCents - before.cashCents,
    otherIncomeDeltaCents: after.otherIncomeCents - before.otherIncomeCents,
    facts: recordFacts(session.run.state, recordId),
    duplicateCode: duplicate.code,
    duplicateData: duplicate.data,
    afterDuplicate,
    duplicateCreatedPosting: afterDuplicate.postingCount !== after.postingCount,
  };
}

// ------------------------------------------------------------------ 5. advance through Night after explicit settlement
{
  const before = snapshot();
  await advanceOneDay();
  const after = snapshot();
  out.nightAfterExplicit = {
    before,
    after,
    postingCountUnchanged: before.postingCount === after.postingCount,
    facts: recordFacts(session.run.state, recordId),
  };
}

// ------------------------------------------------------------------ 6. dual path: auto-settlement then explicit
{
  const unsettled = {
    ...verifiedUnsettledState,
    ecosystemMarkets: {
      ...verifiedUnsettledState.ecosystemMarkets,
      records: (verifiedUnsettledState.ecosystemMarkets?.records ?? []).map((record) =>
        record.id === recordId
          ? {
              ...verifiedRecord,
              endsYearIndex: verifiedUnsettledState.clock.yearIndex,
              endsDay: verifiedUnsettledState.clock.day,
            }
          : record,
      ),
    },
  };
  const before = snapshot(unsettled);
  const afterCompliance = expireEcosystemRecordsForState(unsettled, unsettled.clock);
  const afterLifecycle = advanceFinancialLifecycles(
    afterCompliance,
    unsettled.clock,
    { ecosystemPrograms: run.catalog.ecosystemMarkets?.programs ?? [] },
  ).state;
  const onceKey = ecosystemSettlementOnceKey(verifiedRecord);
  const postings = afterLifecycle.ledger.postings.filter(
    (posting) => posting.onceKey === onceKey || /ecosystem credits/i.test(posting.memo),
  );
  const autoSession = createSession({ ...run, state: afterLifecycle });
  if (autoSession.reflectionPhase) await invokeTool(autoSession, 'end_day', {});
  const explicitAfterAuto = await invokeTool(autoSession, 'settle_ecosystem_credits', {
    recordId,
  });
  out.dualPathAutoThenExplicit = {
    before,
    afterCompliance: snapshot(afterCompliance),
    afterLifecycle: snapshot(afterLifecycle),
    cashDeltaCents: afterLifecycle.finance.cashCents - before.cashCents,
    otherIncomeDeltaCents:
      accountBalanceCents(afterLifecycle.ledger, 'other_income') -
      before.otherIncomeCents,
    settlementPostingCount: postings.length,
    settlementPostings: postings.map((posting) => ({
      id: posting.id,
      memo: posting.memo,
      onceKey: posting.onceKey ?? null,
      entries: posting.entries,
    })),
    facts: recordFacts(afterLifecycle, recordId),
    noticeIds: afterLifecycle.notices
      .filter((notice) => notice.id === `NOTICE-ECOSYSTEM-SETTLED-${recordId}`)
      .map((notice) => notice.id),
    explicitAfterAutoCode: explicitAfterAuto.code,
    balanced: (() => {
      try {
        assertLedgerBalanced(afterLifecycle.ledger);
        return true;
      } catch {
        return false;
      }
    })(),
  };

  // Explicit first, then forced expiry through both Night passes: must stay one.
  const settledState = session.run.state;
  const expiringSettled = {
    ...settledState,
    ecosystemMarkets: {
      ...settledState.ecosystemMarkets,
      records: (settledState.ecosystemMarkets?.records ?? []).map((record) =>
        record.id === recordId
          ? {
              ...record,
              endsYearIndex: settledState.clock.yearIndex,
              endsDay: settledState.clock.day,
            }
          : record,
      ),
    },
  };
  const before2 = snapshot(expiringSettled);
  const afterCompliance2 = expireEcosystemRecordsForState(expiringSettled, expiringSettled.clock);
  const afterLifecycle2 = advanceFinancialLifecycles(
    afterCompliance2,
    expiringSettled.clock,
    { ecosystemPrograms: run.catalog.ecosystemMarkets?.programs ?? [] },
  ).state;
  out.dualPathExplicitThenAuto = {
    before: before2,
    afterLifecycle: snapshot(afterLifecycle2),
    cashDeltaCents: afterLifecycle2.finance.cashCents - before2.cashCents,
    settlementPostingCount: settlementPostings(afterLifecycle2, recordId).length,
    facts: recordFacts(afterLifecycle2, recordId),
    balanced: (() => {
      try {
        assertLedgerBalanced(afterLifecycle2.ledger);
        return true;
      } catch {
        return false;
      }
    })(),
  };
}

// ------------------------------------------------------------------ 7. committed seed-1 year reference
{
  const baseline = JSON.parse(
    await Bun.file('docs/reference/scripted-year-baseline.json').text(),
  ) as {
    seeds: string[];
    attempts: { seed: string; outcome: string; profitCents: number; finalHash: string }[];
    mechanicScenarios: {
      scenario: string;
      seed: string;
      outcome: string;
      ledgerBalanced: boolean;
      targetAccount: string;
      targetValueFlowCents: number;
      toolCodes: { tool: string; code: string }[];
    }[];
  };
  out.committedYearEvidence = {
    seed1Attempt: baseline.attempts.find((attempt) => attempt.seed === '1') ?? null,
    seed1EcosystemScenario:
      baseline.mechanicScenarios.find(
        (scenario) =>
          scenario.seed === '1' &&
          scenario.scenario === 'energy_biogas_ecosystem_credits',
      ) ?? null,
  };
}

out.final = {
  recordId,
  facts: recordFacts(session.run.state, recordId),
  snapshot: snapshot(),
};

console.log(JSON.stringify(out, null, 2));
