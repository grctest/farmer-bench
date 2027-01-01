/**
 * Post-implementation recheck for the disaster-double-recovery-farmer report.
 * Fixed seed 1, public tool registry where the path is public, plus the
 * engine seams named in the report's findings.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  disasterAidPoolRemaining,
  disasterRecoveryCapCents,
  evaluateDisasterAid,
  recordAidFiling,
} from '../../../../src/farmbench/engine/disaster-aid.ts';
import { disasterRecoveryView } from '../../../../src/farmbench/engine/disaster-recovery-view.ts';
import { eventLossCents } from '../../../../src/farmbench/engine/events-breadth.ts';
import { insuranceSettlementNight } from '../../../../src/farmbench/engine/finance/insurance-night.ts';
import {
  createInsurancePolicy,
  reportCropLossNotice,
  cropClaimReadiness,
} from '../../../../src/farmbench/engine/insurance-engine.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../../src/farmbench/tools/registry.ts';

const run = await createRun({ seed: '1' });
const base = run.state;
const field = base.fields[0];
if (field === undefined) throw new Error('no field');

const yearIndex = base.clock.yearIndex;
const day = 90;
const ticks = (day - 1) * 4;
const acres = field.acres;

const policy = {
  ...createInsurancePolicy({
    policyId: 'POL-RECHECK',
    coverageLevel: 0.8,
    unitStructure: 'basic',
    fields: [field.id],
    insuredAcres: acres,
    aph: 180,
    projectedPriceCents: 460,
    premiumRate: 0.05,
    subsidyPct: 0.6,
    cropId: 'corn',
  }),
  status: 'active' as const,
  coverageYearIndex: yearIndex,
  coverageStartDay: 1,
  premiumBilledYearIndex: yearIndex,
};

const state: FarmState = {
  ...base,
  clock: { ...base.clock, day, ticks },
  insurance: { policies: [policy] },
  programsState: {
    applications: [`acreage_report:${yearIndex}:corn:${acres}`],
    funds: {},
  },
  events: [
    ...base.events,
    {
      id: `EV-FLOOD-${day}`,
      eventId: 'flood',
      day,
      yearIndex,
      phase: 'morning',
      startTick: ticks,
      expiresAtTick: ticks + 400,
      severity: 'high',
      affectedSystems: ['agronomy'],
    } as FarmState['events'][number],
  ],
};

const results: Record<string, unknown> = {};

// 1. Aid then prevented planting must not stack past the shared ceiling.
const filed = findTool('file_disaster_aid_documents')?.invoke(state, {
  eventId: 'flood',
  lossDay: day,
  acres,
  kind: 'feed',
  documents: ['feed_inventory', 'loss_evidence'],
});
const afterAid = findTool('claim_disaster_aid')?.invoke(filed!.state, {
  kind: 'feed',
  eventId: 'flood',
  acres,
});
const ppAfterAid = findTool('claim_prevented_planting')?.invoke(
  afterAid!.state,
  { policyId: 'POL-RECHECK', eventId: 'flood', acres },
);
results.aidThenPp = {
  aidCode: afterAid?.code,
  aidCents: (afterAid?.data as { paymentCents?: number })?.paymentCents,
  recovered:
    disasterRecoveryView(afterAid!.state).events.find(
      (event) => event.eventId === 'flood',
    )?.recovery?.postedCents ?? null,
  ppCode: ppAfterAid?.code,
  ppDataCode: (ppAfterAid?.data as { code?: string })?.code,
};

// 2. Prevented planting first is clamped to the cap and blocks later aid.
const ppFirst = findTool('claim_prevented_planting')?.invoke(filed!.state, {
  policyId: 'POL-RECHECK',
  eventId: 'flood',
  acres,
});
const aidAfterPp = findTool('claim_disaster_aid')?.invoke(ppFirst!.state, {
  kind: 'feed',
  eventId: 'flood',
  acres,
});
results.ppThenAid = {
  ppCode: ppFirst?.code,
  ppIndemnity: (ppFirst?.data as { indemnityCents?: number })?.indemnityCents,
  cap: disasterRecoveryCapCents(acres),
  aidCode: aidAfterPp?.code,
};

// 3. evaluateDisasterAid ignores caller-supplied requiredDocuments.
const noDocs = recordAidFiling(state, {
  eventId: 'flood',
  yearIndex,
  lossDay: day,
  filedDay: day,
  acres,
  documents: [],
});
const decision = evaluateDisasterAid(
  noDocs,
  {
    kind: 'feed',
    eventId: 'flood',
    lossDay: day,
    reportedDay: day,
    acres,
    filedDocuments: [],
    requiredDocuments: [],
  },
  disasterAidPoolRemaining(noDocs, 'feed'),
);
results.engineDocGate = { code: decision.code };

// 4. Filing the status readout's kind-specific documents succeeds.
const status = findTool('get_disaster_aid_status')?.invoke(state, {
  kind: 'feed',
});
const required = (status?.data as { requiredDocuments?: string[] })
  ?.requiredDocuments;
const kindFiling = findTool('file_disaster_aid_documents')?.invoke(state, {
  eventId: 'flood',
  lossDay: day,
  acres,
  kind: 'feed',
  documents: required,
});
results.statusVsFiling = {
  required,
  fileCode: kindFiling?.code,
};

// 5. eventLossCents stays bounded at the 2x compound ceiling.
const exposure = 100_000;
results.eventLoss = {
  plain: eventLossCents({
    eventId: 'hail',
    severity: 'high',
    exposureCents: exposure,
  }),
  compound: eventLossCents({
    eventId: 'hail',
    severity: 'high',
    exposureCents: exposure,
    compoundFactor: 50,
  }),
  exposure,
};

// 6. Insurance-only year-end settlement is bounded by the same ceiling.
const settlementPolicy = {
  ...createInsurancePolicy({
    policyId: 'POL-ONLY',
    coverageLevel: 0.8,
    unitStructure: 'basic',
    fields: [field.id],
    insuredAcres: acres,
    aph: 180,
    projectedPriceCents: 460,
    subsidyPct: 0.48,
    premiumRate: 0.078,
    cropId: 'corn',
  }),
  claimYearIndex: yearIndex,
  claimLossDay: day,
  claimReportedDay: day + 1,
  claimNoticeMet: true,
  claimDocumentsComplete: true,
  adjusterHoldUntilDay: day + 2,
};
const settlementClock = {
  ...state.clock,
  day: 365,
  phase: 'night' as const,
  ticks: yearIndex * 1460 + (365 - 1) * 4 + 3,
};
const settlementState: FarmState = {
  ...state,
  clock: settlementClock,
  insurance: { policies: [settlementPolicy] },
  programsState: {
    applications: [
      'filed:acreage_report:100',
      'filed:insurance_sales_closing:10',
      `acreage_report:${yearIndex}:corn:${acres}`,
      'program_doc:proof_of_loss:corn',
    ],
    funds: {},
  },
  harvestLog: [
    { cropId: 'corn', yearIndex, day: 300, bushels: 0, acres },
  ],
};
const settled = insuranceSettlementNight(settlementState, {
  clock: settlementClock,
  seed: '1',
  inspectionProbability: 0,
});
results.insuranceOnlySettlement = {
  settledCents: settled.insurance?.policies[0]?.settledCents ?? 0,
  cap: disasterRecoveryCapCents(acres),
};

// 7. A claim that is both late and undocumented reports both gates.
const lateUndocumented = reportCropLossNotice(
  policy,
  { lossDay: 280, reportedDay: 292, documentsComplete: false },
  0,
);
results.claimReadiness = {
  both: cropClaimReadiness(lateUndocumented, 0, 365),
};

console.log(JSON.stringify(results, null, 2));
