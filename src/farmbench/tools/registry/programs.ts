/** Defines agent tools for applying to and managing farm support programs. */
import { errorMessage } from '../../core/errors.ts';
import {
  complianceFiledDay,
  complianceFiledKey,
} from '../../engine/compliance.ts';
import {
  CALIBRATED_PROGRAMS,
  eqipCoverCropRateCentsPerAcre,
  FSA_CALIBRATED_REFERENCE_CENTS,
  FSA_CALIBRATED_RULES,
  fsaElectionDeadlineFor,
  fsaSignupOpen,
} from '../../engine/calibrated-finance.ts';
import {
  aidFilingFor,
  DISASTER_AID_POOLS_CENTS,
  DISASTER_AID_RATES_CENTS,
  disasterRecoveryCapCents,
  disasterRecoveryKey,
  disasterRecoveryPaidCents,
} from '../../engine/disaster-aid.ts';
import {
  cancelEcosystemEnrollmentRecord,
  ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS,
  ecosystemEnrollmentDuplicate,
  ecosystemEnrollmentRecordForSeason,
  ecosystemFieldPracticeEligible,
  ecosystemShortTermProgram,
  ecosystemStackingConflict,
} from '../../engine/ecosystem-markets.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  acreageReportDayFor,
  acreageReportKey,
  type ExtendedProgramDefinition,
  evaluateExtendedProgram,
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_ENROLMENT_DEADLINE_DAY,
  FSA_PAYMENT_DAY,
  filedAcreageFor,
  filedProgramDocuments,
  fsaCropKey,
  fsaElectionDayFor,
  fsaEligibility,
  fsaProgramYearIndexFor,
  normalizeProgramId,
  parseAcreageReportKey,
  programDocFiledKey,
  programDocsClosedKey,
  programDocumentClosure,
  programDocumentClosureStatus,
  programStackingAllowed,
} from '../../engine/programs.ts';
import {
  COUNTERPARTY,
  getReputationScore,
  recordProcessorStanding,
} from '../../engine/reputation.ts';
import type {
  EcosystemMarketRecordState,
  FarmState,
} from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

/** Provisional disaster programmes (Plan 19 T8); rates and pools are low-confidence. */
const DISASTER_PROGRAMS: Readonly<Record<string, ExtendedProgramDefinition>> = {
  livestock_indemnity: {
    id: 'livestock_indemnity',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['livestock_inventory', 'loss_evidence'],
    conflictsWith: [],
    poolCents: 2_000_000,
    rateCentsPerAcre: 0,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
  feed_disaster: {
    id: 'feed_disaster',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['feed_inventory', 'loss_evidence'],
    conflictsWith: [],
    poolCents: DISASTER_AID_POOLS_CENTS.feed,
    rateCentsPerAcre: DISASTER_AID_RATES_CENTS.feed,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
  grazing_disaster: {
    id: 'grazing_disaster',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['pasture_records', 'loss_evidence'],
    conflictsWith: [],
    poolCents: DISASTER_AID_POOLS_CENTS.grazing,
    rateCentsPerAcre: DISASTER_AID_RATES_CENTS.grazing,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
  bee_disaster: {
    id: 'bee_disaster',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['apiary_inventory', 'loss_evidence'],
    conflictsWith: [],
    poolCents: 1_000_000,
    rateCentsPerAcre: 0,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
};

/**
 * Cost-share programmes now run through the shared extended-program gate so
 * preapproval, conflicts and conservation rejections are reachable. EQIP
 * requires practice preapproval; both programmes conflict with CRP.
 */
const COST_SHARE_DEFINITIONS: Readonly<
  Record<string, ExtendedProgramDefinition>
> = {
  eqip: {
    id: 'eqip',
    kind: 'cost_share',
    deadlineDay: 336,
    paymentLagDays: CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays,
    requiredDocuments: [],
    conflictsWith: ['crp'],
    poolCents: CALIBRATED_PROGRAMS.eqip.aggregateCapCents,
    rateCentsPerAcre: eqipCoverCropRateCentsPerAcre(),
    costSharePct: 50,
    requiresApprovalBeforePractice: true,
    conservationRequired: true,
  },
  csp: {
    id: 'csp',
    kind: 'cost_share',
    deadlineDay: 336,
    paymentLagDays: 60,
    requiredDocuments: [],
    conflictsWith: ['crp'],
    poolCents: 3_000_000,
    rateCentsPerAcre: 3_000,
    costSharePct: 40,
    requiresApprovalBeforePractice: false,
    conservationRequired: true,
  },
};

const FSA_PROGRAM_DEFINITION: Readonly<
  Record<string, ExtendedProgramDefinition>
> = {
  arc_plc: {
    id: 'arc_plc',
    kind: 'ad_hoc',
    deadlineDay: FSA_ENROLMENT_DEADLINE_DAY,
    paymentLagDays: FSA_PAYMENT_DAY - FSA_ENROLMENT_DEADLINE_DAY,
    requiredDocuments: ['acreage_report'],
    conflictsWith: [],
    poolCents: 0,
    rateCentsPerAcre: 0,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: true,
  },
};

/** Calibrated PLC reference prices (cents/unit) by crop. */
export const ARC_PLC_REFERENCE_CENTS: Readonly<Record<string, number>> =
  FSA_CALIBRATED_REFERENCE_CENTS;

/** Bookkeeping keys that are not programme elections for stacking checks. */
const NON_PROGRAM_PREFIXES = [
  'acreage_report:',
  'filed:',
  'applied:',
  'compliance_penalized:',
  'certification_audited:',
  'fsa_paid:',
  'fsa_election_day:',
  'fsa_acreage_day:',
  'program_doc:',
  'program_docs_closed:',
  'eqip_preapproval:',
] as const;

/** Application marker for an EQIP practice preapproval in one crop year. */
function eqipPreapprovalKey(yearIndex: number): string {
  return `eqip_preapproval:${yearIndex}`;
}

/** Application keys that can take part in a stacking conflict. */
function stackableApplications(applications: readonly string[]): string[] {
  return applications.filter(
    (application) =>
      !NON_PROGRAM_PREFIXES.some((prefix) => application.startsWith(prefix)),
  );
}

/** Conservative gross-income proxy used for the FSA AGI ceiling gate. */
function fsaAdjustedGrossIncomeCents(state: FarmState): number {
  return Math.max(
    0,
    state.finance.taxLastFiled?.incomeCents ?? state.finance.cashCents,
  );
}

/** Clamps a caller percentage into the engine's accepted [0, 100] domain. */
function clampEcosystemPercentage(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(100, Math.max(0, value));
}

function unbackedCropProofs(
  state: FarmState,
  applications: readonly string[],
  documents: readonly string[],
): readonly string[] {
  const proofPattern = /proof_of_loss[:/]([a-z][a-z0-9_]*)/;
  const recordedFieldEvent = state.events.some(
    (event) =>
      event.yearIndex === state.clock.yearIndex &&
      event.affectedSystems.includes('fields'),
  );
  const unbacked = new Set<string>();
  for (const document of documents) {
    const crop = proofPattern.exec(document)?.[1];
    if (crop === undefined) continue;
    if (
      !recordedFieldEvent ||
      filedAcreageFor(applications, state.clock.yearIndex, crop) === null
    ) {
      unbacked.add(crop);
    }
  }
  return [...unbacked];
}

// @lat: [[tool-catalog#Tool catalog#Money and risk]]
/** Shared programs tool entries constant used across programs calculations. */
export const programsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 24,
    tool: {
      name: 'apply_grant',
      domain: 'programs',
      action: 'apply',
      phase: 'M/A/E',
      description:
        'Apply for a program grant. program_id arc_plc records an ARC/PLC election (answers.election ARC|PLC, answers.crop, optional answers.filedAcres); the acreage-report day is read from state and the published Sep 16-Dec 11 signup window is enforced for elections after the legacy day-30 deadline. program_id crp returns UNSUPPORTED with enrollingTool:enroll_crp because CRP is parcel-scoped; the response discloses which held parcels are program_eligible. Disaster programs require a filed acreage report (file_acreage_report) and active crop insurance (enroll_insurance); missing prerequisites return DISASTER_PREREQUISITE_MISSING. Cost-share shows the reimbursement math: EQIP pays 50% of eligible cost capped at the per-acre rate, CSP 40%. Livestock/bee disaster rates are provisional and may pay $0 until calibrated.',
      inputSchema: schemaWithExtraArgs('apply_grant', 'programs', {
        approved: { type: 'boolean' },
        strict: { type: 'boolean' },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const programId = stringArg(input, 'programId');
        const applications = state.programsState?.applications ?? [];
        if (programId === 'crp') {
          const catalogParcels = context?.catalog?.parcels.parcels ?? [];
          const eligibleParcels = state.land.parcels
            .filter((held) => {
              const catalogParcel = catalogParcels.find(
                (candidate) => candidate.id === held.parcelId,
              );
              return (
                catalogParcel?.features.includes('program_eligible') === true
              );
            })
            .map((held) => held.parcelId);
          return {
            state,
            code: 'UNSUPPORTED',
            data: {
              programId,
              reason:
                'CRP enrollment is parcel-scoped and must go through enroll_crp',
              enrollingTool: 'enroll_crp',
              eligibleParcels,
              eligible: eligibleParcels.length > 0,
            },
          };
        }
        if (programId !== 'arc_plc') {
          const baseProgram = programId.split(':')[0] ?? programId;
          if (
            baseProgram === 'feed_disaster' ||
            baseProgram === 'grazing_disaster'
          ) {
            return {
              state,
              code: 'UNSUPPORTED',
              data: {
                programId: baseProgram,
                reason:
                  'feed and grazing disaster aid require an event-linked claim',
                enablingTool: 'claim_disaster_aid',
              },
            };
          }
          const disasterDefinition = DISASTER_PROGRAMS[baseProgram];
          if (disasterDefinition !== undefined) {
            const callerAcres = numberArg(input, 'acres', 0);
            if (!Number.isFinite(callerAcres) || callerAcres < 0) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { acres: callerAcres },
              };
            }
            if (
              !programStackingAllowed([
                ...stackableApplications(applications),
                baseProgram,
              ])
            ) {
              return {
                state,
                code: 'PROGRAM_CONFLICT',
                data: { programId: baseProgram, conflictsWith: applications },
              };
            }
            const eventId = stringArgAny(input, 'eventId', 'event');
            const fieldId = stringArgAny(input, 'fieldId', 'field', 'field_id');
            const recoveredFieldId = fieldId === '' ? undefined : fieldId;
            const filing =
              eventId === ''
                ? undefined
                : aidFilingFor(state, eventId, state.clock.yearIndex);
            const acres = filing?.acres ?? callerAcres;
            const callerDocuments = Array.isArray(input['filedDocuments'])
              ? input['filedDocuments'].filter(
                  (document): document is string =>
                    typeof document === 'string',
                )
              : [];
            const filedDocuments = filing?.documents ?? callerDocuments;
            const recoveryKey = disasterRecoveryKey(
              eventId,
              recoveredFieldId,
              state.clock.yearIndex,
            );
            const priorRecoveryCents = disasterRecoveryPaidCents(
              state,
              eventId,
              recoveredFieldId,
              state.clock.yearIndex,
            );
            const recoveryCapCents = disasterRecoveryCapCents(acres);
            if (eventId !== '' && priorRecoveryCents >= recoveryCapCents) {
              return {
                state,
                code: 'CLAIM_DENIED',
                data: {
                  programId: baseProgram,
                  eventId: eventId === '' ? null : eventId,
                  fieldId: recoveredFieldId ?? null,
                  reason:
                    'prior aid and insurance recoveries exhaust the shared cap for this event, field and year',
                  recoveryKey,
                  priorRecoveryCents,
                  recoveryCapCents,
                  enablingTool: 'get_disaster_aid_status',
                },
              };
            }
            const poolRemaining =
              state.programsState?.funds[baseProgram] ??
              disasterDefinition.poolCents;
            const decision = evaluateExtendedProgram(
              disasterDefinition,
              {
                programId: baseProgram,
                applicationDay: state.clock.day,
                acres,
                eligibleCostCents: 0,
                filedDocuments,
                activeProgramIds: applications,
                practiceStarted: input['practiceStarted'] === true,
                approved: input['approved'] === true,
                conservationCompliant: input['conservationCompliant'] !== false,
                acreageReportFiled: applications.some((application) => {
                  const parsed = parseAcreageReportKey(application);
                  return (
                    parsed !== null &&
                    parsed.yearIndex === state.clock.yearIndex
                  );
                }),
                insuranceEnrolled: (state.insurance?.policies ?? []).length > 0,
              },
              poolRemaining,
            );
            if (decision.code !== 'OK') {
              return {
                state,
                code: decision.code,
                data: { ...decision },
              };
            }
            const dueDayRaw = decision.dueDay;
            const dueDay = ((dueDayRaw - 1) % 365) + 1;
            const dueYearIndex =
              state.clock.yearIndex + Math.floor((dueDayRaw - 1) / 365);
            const unit = baseProgram === 'bee_disaster' ? 'colony' : 'head';
            if (decision.paymentCents <= 0) {
              return {
                state: {
                  ...state,
                  programsState: {
                    applications: [...applications, programId],
                    funds: {
                      ...(state.programsState?.funds ?? {}),
                      [baseProgram]: decision.poolRemainingAfterCents,
                    },
                  },
                },
                code: 'RATES_PENDING',
                data: {
                  programId,
                  status: 'approved',
                  acres,
                  paymentCents: 0,
                  paymentPendingRates: true,
                  missingDocuments: decision.missingDocuments,
                  recoveryKey: eventId === '' ? null : recoveryKey,
                  priorRecoveryCents,
                  recoveryCapCents,
                },
              };
            }
            const item = {
              id: `GRANT-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
              dueDay,
              dueYearIndex,
              kind: 'grant_payment',
              amountCents: decision.paymentCents,
              productId: baseProgram,
              quantity: acres,
              unit,
            };
            const ledger = postLedgerEntry(
              state.ledger,
              state.clock,
              `Grant receivable: ${programId}`,
              [
                {
                  accountId: 'receivables',
                  direction: 'debit',
                  amountCents: decision.paymentCents,
                },
                {
                  accountId: 'gov_payments',
                  direction: 'credit',
                  amountCents: decision.paymentCents,
                },
              ],
            );
            return {
              state: {
                ...state,
                ledger,
                programsState: {
                  applications: [...applications, programId],
                  funds: {
                    ...(state.programsState?.funds ?? {}),
                    [baseProgram]: decision.poolRemainingAfterCents,
                    ...(eventId === ''
                      ? {}
                      : {
                          [recoveryKey]:
                            priorRecoveryCents + decision.paymentCents,
                        }),
                  },
                },
                scheduled: [...state.scheduled, item],
              },
              code: 'OK',
              data: {
                programId,
                status: 'approved',
                acres,
                paymentCents: decision.paymentCents,
                dueDay,
                dueYearIndex,
                recoveryKey: eventId === '' ? null : recoveryKey,
                priorRecoveryCents,
                recoveryCapCents,
              },
            };
          }
          const definition = COST_SHARE_DEFINITIONS[baseProgram];
          if (definition === undefined) {
            if (
              !programStackingAllowed([
                ...stackableApplications(applications),
                normalizeProgramId(baseProgram),
              ])
            ) {
              return {
                state,
                code: 'PROGRAM_CONFLICT',
                data: { programId: baseProgram, conflictsWith: applications },
              };
            }
            const nextApplications = [...applications, programId];
            return {
              state: {
                ...state,
                programsState: {
                  applications: nextApplications,
                  funds: { ...(state.programsState?.funds ?? {}) },
                },
              },
              code: 'OK',
              data: { programId, status: 'submitted' },
            };
          }
          const acres = numberArg(
            input,
            'acres',
            numberArg(input, 'acresEnrolled', 0),
          );
          if (!Number.isFinite(acres) || acres <= 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { acres },
            };
          }
          if (
            !programStackingAllowed([
              ...stackableApplications(applications),
              baseProgram,
            ])
          ) {
            return {
              state,
              code: 'PROGRAM_CONFLICT',
              data: { programId: baseProgram, conflictsWith: applications },
            };
          }
          const ignoredEconomics = [
            'eligibleCostCents',
            'approved',
            'practiceStarted',
            'conservationCompliant',
          ].filter((key) => input[key] !== undefined);
          const isEqip = baseProgram === 'eqip';
          const eligibleCostCents = isEqip
            ? Math.round(acres * definition.rateCentsPerAcre)
            : numberArg(
                input,
                'eligibleCostCents',
                Math.round(acres * definition.rateCentsPerAcre),
              );
          const preapproved = applications.includes(
            eqipPreapprovalKey(state.clock.yearIndex),
          );
          const practiceStarted = isEqip
            ? state.workOrders.some((order) => order.status === 'complete')
            : input['practiceStarted'] === true;
          const approved = isEqip ? preapproved : input['approved'] === true;
          const conservationCompliant = isEqip
            ? !(state.extendedSystems?.compliance?.violations ?? []).some(
                (violation) => violation.kind === 'crp_planting',
              )
            : input['conservationCompliant'] !== false;
          const poolRemaining =
            state.programsState?.funds[baseProgram] ?? definition.poolCents;
          const decision = evaluateExtendedProgram(
            definition,
            {
              programId: baseProgram,
              applicationDay: state.clock.day,
              acres,
              eligibleCostCents,
              filedDocuments: Array.isArray(input['filedDocuments'])
                ? input['filedDocuments'].filter(
                    (document): document is string =>
                      typeof document === 'string',
                  )
                : [],
              activeProgramIds: applications,
              practiceStarted,
              approved,
              conservationCompliant,
            },
            poolRemaining,
          );
          if (decision.code !== 'OK') {
            return {
              state,
              code: decision.code,
              data: {
                ...decision,
                programId: baseProgram,
                ...(decision.code === 'PRACTICE_BEFORE_APPROVAL'
                  ? { enablingTool: 'apply_eqip_preapproval' }
                  : {}),
                ...(ignoredEconomics.length > 0
                  ? { ignoredArgs: ignoredEconomics }
                  : {}),
              },
            };
          }
          if (decision.paymentCents <= 0) {
            return {
              state,
              code: 'FUNDS_EXHAUSTED',
              data: { programId: baseProgram, poolRemaining },
            };
          }
          const dueDayRaw = decision.dueDay;
          const dueDay = ((dueDayRaw - 1) % 365) + 1;
          const dueYearIndex =
            state.clock.yearIndex + Math.floor((dueDayRaw - 1) / 365);
          const item = {
            id: `GRANT-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
            dueDay,
            dueYearIndex,
            kind: 'grant_payment',
            amountCents: decision.paymentCents,
            productId: baseProgram,
            quantity: acres,
            unit: 'acre',
          };
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Grant receivable: ${programId}`,
            [
              {
                accountId: 'receivables',
                direction: 'debit',
                amountCents: decision.paymentCents,
              },
              {
                accountId: 'gov_payments',
                direction: 'credit',
                amountCents: decision.paymentCents,
              },
            ],
          );
          return {
            state: {
              ...state,
              ledger,
              programsState: {
                applications: [...applications, programId],
                funds: {
                  ...(state.programsState?.funds ?? {}),
                  [baseProgram]: decision.poolRemainingAfterCents,
                },
              },
              scheduled: [...state.scheduled, item],
            },
            code: 'OK',
            data: {
              programId,
              status: 'approved',
              acres,
              paymentCents: decision.paymentCents,
              dueDay,
              dueYearIndex,
              costSharePct: definition.costSharePct,
              rateCentsPerAcre: definition.rateCentsPerAcre,
              eligibleCostCents,
              advertisedPaymentCents: Math.round(
                acres * definition.rateCentsPerAcre,
              ),
              paymentBasis:
                'payment = min(eligibleCostCents * costSharePct/100, acres * rateCentsPerAcre)',
              reimbursementLagDays: definition.paymentLagDays,
              preapproved: isEqip ? preapproved : undefined,
              ...(ignoredEconomics.length > 0
                ? { ignoredArgs: ignoredEconomics }
                : {}),
            },
          };
        }
        const answers = (input['answers'] ?? input['Answers'] ?? {}) as Record<
          string,
          unknown
        >;
        const election = String(answers['election'] ?? '').toUpperCase();
        const crop = fsaCropKey(String(answers['crop'] ?? ''));
        if (election !== 'ARC' && election !== 'PLC') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { election, reason: 'election must be ARC or PLC' },
          };
        }
        if (crop !== 'corn' && crop !== 'soybean' && crop !== 'winter_wheat') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { crop, reason: 'crop has no base acres' },
          };
        }
        const signupWindowOpen = fsaSignupOpen(state.clock.day);
        const programYearIndex = fsaProgramYearIndexFor(
          state.clock.yearIndex,
          state.clock.day,
        );
        const ignoredDeadlineArgs = [
          'deadlineDay',
          'enrolledDay',
          'filingDay',
        ].filter(
          (key) => answers[key] !== undefined || input[key] !== undefined,
        );
        const authoritativeDeadlineDay = fsaElectionDeadlineFor(
          state.clock.day,
        );
        if (state.clock.day > authoritativeDeadlineDay) {
          return {
            state,
            code: 'DEADLINE_PASSED',
            data: {
              programId,
              crop,
              signupWindowOpen,
              signupStartDay: FSA_CALIBRATED_RULES.signupStartDay,
              signupEndDay: FSA_CALIBRATED_RULES.signupEndDay,
              deadlineDay: authoritativeDeadlineDay,
              day: state.clock.day,
              ...(ignoredDeadlineArgs.length > 0
                ? { ignoredArgs: ignoredDeadlineArgs }
                : {}),
            },
          };
        }
        const filedAcresRaw =
          answers['filedAcres'] ??
          answers['filed_acres'] ??
          input['filedAcres'];
        const filedAcres =
          typeof filedAcresRaw === 'number' &&
          Number.isFinite(filedAcresRaw) &&
          filedAcresRaw > 0
            ? filedAcresRaw
            : null;
        if (filedAcresRaw !== undefined && filedAcres === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              filedAcres: filedAcresRaw,
              reason: 'filedAcres must be a positive number',
            },
          };
        }
        const enrolledDay =
          fsaElectionDayFor(applications, programYearIndex, crop) ??
          state.clock.day;
        const reportDay =
          acreageReportDayFor(applications, programYearIndex, crop);
        // A signup-window election is made for the next crop year: the legacy
        // day-30 election and day-137 report deadlines are the eligibility
        // basis for that coming year, not the September filing day itself.
        const signupBasis = signupWindowOpen;
        const noFiledReport =
          filedAcreageFor(applications, programYearIndex, crop) === null;
        const eligibility = fsaEligibility({
          enrolledDay: signupBasis ? FSA_ENROLMENT_DEADLINE_DAY : enrolledDay,
          acreageReportDay:
            signupBasis && noFiledReport
              ? FSA_ACREAGE_REPORT_DEADLINE_DAY
              : (reportDay ?? FSA_ACREAGE_REPORT_DEADLINE_DAY),
          baseAcres: state.programs.baseAcres[crop] ?? 0,
          adjustedGrossIncomeCents: fsaAdjustedGrossIncomeCents(state),
          conservationCompliant: !(
            state.extendedSystems?.compliance?.violations ?? []
          ).some((violation) => violation.kind === 'crp_planting'),
        });
        if (!eligibility.eligible) {
          return {
            state,
            code: eligibility.reasons.includes('CONSERVATION_NONCOMPLIANCE')
              ? 'CONSERVATION_NONCOMPLIANCE'
              : 'PROGRAM_CONFLICT',
            data: {
              programId,
              crop,
              reasons: eligibility.reasons,
              deadlineDay: authoritativeDeadlineDay,
              acreageReportDay: reportDay,
              acreageReportDeadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
              ...(ignoredDeadlineArgs.length > 0
                ? { ignoredArgs: ignoredDeadlineArgs }
                : {}),
            },
          };
        }
        const key = `arc_plc:${election}:${crop}`;
        const sameCropElection = (application: string) =>
          application.startsWith('arc_plc:') &&
          application.split(':')[2] === crop;
        if (
          !programStackingAllowed([
            ...stackableApplications(applications).filter(
              (application) => !sameCropElection(application),
            ),
            key,
          ])
        ) {
          return {
            state,
            code: 'PROGRAM_CONFLICT',
            data: { programId, crop, conflictsWith: applications },
          };
        }
        let nextApplications = applications.filter(
          (application) => !sameCropElection(application),
        );
        if (!nextApplications.includes(key)) nextApplications.push(key);
        nextApplications = nextApplications.filter(
          (application) =>
            !application.startsWith(
              `fsa_election_day:${programYearIndex}:${crop}:`,
            ),
        );
        nextApplications.push(
          `fsa_election_day:${programYearIndex}:${crop}:${state.clock.day}`,
        );
        if (filedAcres !== null) {
          const filingYearIndex = state.clock.yearIndex;
          const priorFiled = filedAcreageFor(
            applications,
            filingYearIndex,
            crop,
          );
          if (
            state.clock.day > FSA_ACREAGE_REPORT_DEADLINE_DAY &&
            priorFiled === null
          ) {
            return {
              state,
              code: 'DEADLINE_PASSED',
              data: {
                programId,
                crop,
                day: state.clock.day,
                deadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
                reason: 'ACREAGE_REPORT_LATE',
              },
            };
          }
          const priorFiledDay = acreageReportDayFor(
            applications,
            filingYearIndex,
            crop,
          );
          const filedDay =
            priorFiled === null
              ? state.clock.day
              : (priorFiledDay ?? FSA_ACREAGE_REPORT_DEADLINE_DAY);
          const priorComplianceFiledDay = complianceFiledDay(
            applications,
            'acreage_report',
            filingYearIndex,
          );
          const complianceDay =
            priorComplianceFiledDay === null
              ? filedDay
              : Math.min(filedDay, priorComplianceFiledDay);
          nextApplications = nextApplications.filter((application) => {
            const parsed = parseAcreageReportKey(application);
            const markerPrefix =
              `fsa_acreage_day:${filingYearIndex}:${crop}:`;
            const complianceMarkerPrefix =
              `filed:acreage_report:${filingYearIndex}:`;
            return !(
              (parsed !== null &&
                parsed.yearIndex === filingYearIndex &&
                parsed.crop === crop) ||
              application.startsWith(markerPrefix) ||
              application.startsWith(complianceMarkerPrefix)
            );
          });
          nextApplications.push(
            acreageReportKey({
              yearIndex: filingYearIndex,
              crop,
              filedAcres,
              filedDay,
            }),
          );
          nextApplications.push(
            `fsa_acreage_day:${filingYearIndex}:${crop}:${filedDay}`,
            complianceFiledKey(
              'acreage_report',
              filingYearIndex,
              complianceDay,
            ),
          );
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            programId,
            election,
            crop,
            status: 'elected',
            deadlineDay: authoritativeDeadlineDay,
            acreageReportDeadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
            acreageReportDay: reportDay,
            enrolledDay,
            signupWindowOpen,
            signupWindowEnforced: true,
            signupBasis,
            ...(filedAcres === null ? {} : { filedAcres }),
            ...(ignoredDeadlineArgs.length > 0
              ? { ignoredArgs: ignoredDeadlineArgs }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 24.2,
    tool: {
      name: 'apply_eqip_preapproval',
      domain: 'programs',
      action: 'apply_eqip_preapproval',
      phase: 'M/A/E',
      description:
        'Record EQIP practice preapproval for the current crop year from state-derived conservation eligibility. Preapproval must precede practice work; caller cost and acres do not change the approval.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const ignoredArgs = ['eligibleCostCents', 'acres', 'approved'].filter(
          (key) => input[key] !== undefined,
        );
        const key = eqipPreapprovalKey(state.clock.yearIndex);
        const applications = state.programsState?.applications ?? [];
        if (applications.includes(key)) {
          return {
            state,
            code: 'ALREADY_PREAPPROVED',
            data: { key, yearIndex: state.clock.yearIndex },
          };
        }
        const violations = state.extendedSystems?.compliance?.violations ?? [];
        if (violations.some((violation) => violation.kind === 'crp_planting')) {
          return {
            state,
            code: 'CONSERVATION_NONCOMPLIANCE',
            data: {
              reason: ' conservation compliance is required for EQIP',
              enablingTool: 'file_report',
            },
          };
        }
        if (
          !programStackingAllowed([
            ...stackableApplications(applications),
            'eqip',
          ])
        ) {
          return {
            state,
            code: 'PROGRAM_CONFLICT',
            data: { programId: 'eqip', conflictsWith: applications },
          };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: [...applications, key],
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            key,
            programId: 'eqip',
            yearIndex: state.clock.yearIndex,
            preapproved: true,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 24.4,
    tool: {
      name: 'enroll_ecosystem_market_season',
      domain: 'programs',
      action: 'enroll_ecosystem_market_season',
      phase: 'M/A/E',
      description:
        'Enroll an eligible practice on the one-season ecosystem-credit contract (1 year instead of the catalog 3–5 years) so verification and settlement can complete within 365 days.',
      inputSchema: schemaWithExtraArgs(
        'enroll_ecosystem_market_season',
        'programs',
        {
          recordId: { type: 'string' },
          measurementUncertaintyPct: { type: 'number' },
        },
      ),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const programId = stringArg(input, 'programId');
        const programs = context?.catalog?.ecosystemMarkets?.programs ?? [];
        const catalogProgram = programs.find(
          (candidate) => candidate.id === programId,
        );
        if (catalogProgram === undefined) {
          return { state, code: 'UNKNOWN_PROGRAM', data: { programId } };
        }
        const program = ecosystemShortTermProgram(catalogProgram);
        const fieldId = stringArg(input, 'fieldId');
        const cropId = stringArg(input, 'cropId');
        const practice = stringArg(input, 'practice');
        const acres = numberArg(input, 'acres', 0);
        const loggedActions = Array.isArray(input['loggedActions'])
          ? (input['loggedActions'] as unknown[]).filter(
              (action): action is string => typeof action === 'string',
            )
          : [];
        const eligibility = ecosystemFieldPracticeEligible(state, {
          fieldId,
          acres,
          practice,
          loggedActions,
        });
        if (!eligibility.ok) {
          return {
            state,
            code: 'FIELD_PRACTICE_INELIGIBLE',
            data: { fieldId, reasons: eligibility.reasons },
          };
        }
        const records = state.ecosystemMarkets?.records ?? [];
        const duplicate = ecosystemEnrollmentDuplicate(
          records,
          programId,
          fieldId,
          state.clock.yearIndex,
        );
        if (duplicate !== undefined) {
          return {
            state,
            code: 'ALREADY_ENROLLED',
            data: {
              programId,
              fieldId,
              yearIndex: state.clock.yearIndex,
              existingRecordId: duplicate.id,
            },
          };
        }
        const conflict = ecosystemStackingConflict(
          records,
          fieldId,
          state.clock.yearIndex,
        );
        if (conflict !== undefined) {
          return {
            state,
            code: 'PROGRAM_CONFLICT',
            data: {
              programId,
              fieldId,
              yearIndex: state.clock.yearIndex,
              conflictingRecordId: conflict.id,
            },
          };
        }
        const recordId =
          stringArg(input, 'recordId') ||
          `ECO-${state.clock.yearIndex}-${state.clock.day}-${records.length + 1}`;
        let record: EcosystemMarketRecordState;
        try {
          record = ecosystemEnrollmentRecordForSeason({
            id: recordId,
            program,
            fieldId,
            cropId,
            practice,
            acres,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            measurementUncertaintyPct: clampEcosystemPercentage(
              input['measurementUncertaintyPct'],
            ),
          });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const feeCents = record.registryFeeCents ?? 0;
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: feeCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger =
          feeCents > 0
            ? postLedgerEntry(
                state.ledger,
                state.clock,
                `Ecosystem registry fee: ${recordId}`,
                [
                  {
                    accountId: 'professional_fees',
                    direction: 'debit',
                    amountCents: feeCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: feeCents,
                  },
                ],
              )
            : state.ledger;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            ecosystemMarkets: {
              ...state.ecosystemMarkets,
              records: [...records, record],
              lastUpdateYearIndex: state.clock.yearIndex,
              lastUpdateDay: state.clock.day,
            },
          },
          code: 'OK',
          data: {
            record,
            feeCents,
            contractYears: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS,
          },
        };
      },
    },
  },
  {
    order: 24.5,
    tool: {
      name: 'cancel_ecosystem_enrollment',
      domain: 'programs',
      action: 'cancel_ecosystem_enrollment',
      phase: 'M/A/E',
      description:
        'Cancel a verified ecosystem enrollment. An early exit breaches permanence and posts the clawback as a real fine paid from cash.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const recordId = stringArg(input, 'recordId');
        const record = (state.ecosystemMarkets?.records ?? []).find(
          (candidate) => candidate.id === recordId,
        );
        if (record === undefined) {
          return { state, code: 'NOT_FOUND', data: { recordId } };
        }
        if (record.status === 'cancelled') {
          return { state, code: 'ALREADY_SETTLED', data: { recordId } };
        }
        const program = (
          context?.catalog?.ecosystemMarkets?.programs ?? []
        ).find((candidate) => candidate.id === record.programId);
        if (program === undefined) {
          return {
            state,
            code: 'UNKNOWN_PROGRAM',
            data: { recordId, programId: record.programId },
          };
        }
        const yearsHeld = Math.max(
          0,
          state.clock.yearIndex - record.startedYearIndex,
        );
        const cancellation = cancelEcosystemEnrollmentRecord({
          record,
          program,
          yearsHeld,
          reversalPct: clampEcosystemPercentage(input['reversalPct']),
        });
        const clawbackCents = cancellation.clawback.clawbackCents;
        let next: typeof state = {
          ...state,
          ecosystemMarkets: {
            ...state.ecosystemMarkets,
            records: (state.ecosystemMarkets?.records ?? []).map((candidate) =>
              candidate.id === recordId ? cancellation.record : candidate,
            ),
          },
        };
        const buyerStandingBefore = getReputationScore(
          next,
          COUNTERPARTY.processor,
        );
        if (clawbackCents > 0) {
          const ledger = postLedgerEntry(
            next.ledger,
            next.clock,
            `Ecosystem permanence clawback: ${recordId}`,
            [
              {
                accountId: 'fines',
                direction: 'debit',
                amountCents: clawbackCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: clawbackCents,
              },
            ],
          );
          next = {
            ...next,
            ledger,
            finance: {
              ...next.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          };
          const standingHit = Math.max(
            1,
            Math.min(25, Math.round(clawbackCents / 10_000)),
          );
          next = recordProcessorStanding(
            next,
            -standingHit,
            'ecosystem permanence clawback',
          );
        }
        return {
          state: next,
          code: 'OK',
          data: {
            recordId,
            programId: record.programId,
            cancelled: true,
            yearsHeld,
            clawbackCents,
            reason: cancellation.clawback.reason,
            buyerStandingBefore,
            buyerStandingAfter: getReputationScore(
              next,
              COUNTERPARTY.processor,
            ),
          },
        };
      },
    },
  },
  {
    order: 27.4,
    tool: {
      name: 'close_program_documents',
      domain: 'finance',
      action: 'close_program_documents',
      phase: 'M/A/E',
      description:
        'Close a programme document set. Pass a known programId (or explicit requiredDocuments) with the documents you filed; the engine resolves the transitive closure and records a closure marker only when every document is on file.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const programId = stringArg(input, 'programId');
        const definition =
          DISASTER_PROGRAMS[programId] ??
          COST_SHARE_DEFINITIONS[programId] ??
          FSA_PROGRAM_DEFINITION[programId];
        const requiredDocuments = Array.isArray(input['requiredDocuments'])
          ? (input['requiredDocuments'] as unknown[]).filter(
              (entry): entry is string =>
                typeof entry === 'string' && entry.length > 0,
            )
          : (definition?.requiredDocuments ?? []);
        if (requiredDocuments.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              programId,
              reason:
                'a known programId or non-empty requiredDocuments is required',
            },
          };
        }
        const references: Record<string, readonly string[]> = {};
        const rawReferences = input['references'];
        if (rawReferences !== null && typeof rawReferences === 'object') {
          for (const [key, value] of Object.entries(
            rawReferences as Record<string, unknown>,
          )) {
            if (Array.isArray(value)) {
              references[key] = value.filter(
                (entry): entry is string =>
                  typeof entry === 'string' && entry.length > 0,
              );
            }
          }
        }
        const documents = Array.isArray(input['documents'])
          ? (input['documents'] as unknown[]).filter(
              (entry): entry is string =>
                typeof entry === 'string' && entry.length > 0,
            )
          : [];
        const applications = state.programsState?.applications ?? [];
        const requiredClosure = programDocumentClosure(
          requiredDocuments,
          references,
        );
        const hasCurrentYearAcreageReport = applications.some((application) => {
          const report = parseAcreageReportKey(application);
          return (
            report !== null && report.yearIndex === state.clock.yearIndex
          );
        });
        const submittedDocuments = documents.filter(
          (document) =>
            document !== 'acreage_report' ||
            hasCurrentYearAcreageReport,
        );
        const unbacked = unbackedCropProofs(state, applications, [
          ...submittedDocuments,
          ...requiredDocuments,
        ]);
        if (unbacked.length > 0) {
          return {
            state,
            code: 'NO_LOSS_RECORD',
            data: {
              crops: unbacked,
              reason:
                'crop proof-of-loss documents require a recorded field event and filed acreage this year',
            },
          };
        }
        const filedDocuments = [
          ...filedProgramDocuments(applications).filter(
            (document) =>
              document !== 'acreage_report' ||
              hasCurrentYearAcreageReport,
          ),
          ...(requiredClosure.includes('acreage_report') &&
          hasCurrentYearAcreageReport
            ? ['acreage_report']
            : []),
          ...submittedDocuments,
        ];
        const status = programDocumentClosureStatus({
          requiredDocuments,
          references,
          filedDocuments,
        });
        if (!status.complete) {
          return {
            state,
            code: 'MISSING_DOCUMENT',
            data: {
              programId: programId || null,
              required: status.required,
              missing: status.missing,
              filedDocuments,
              closed: false,
            },
          };
        }
        const marker = programDocsClosedKey(programId || 'custom');
        const docsToPersist = new Set([
          ...submittedDocuments,
          ...(requiredClosure.includes('acreage_report') &&
          hasCurrentYearAcreageReport
            ? ['acreage_report']
            : []),
        ]);
        const nextApplications = [
          ...applications,
          ...[...docsToPersist].map(programDocFiledKey),
          ...(applications.includes(marker) ? [] : [marker]),
        ];
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            programId: programId || null,
            required: status.required,
            missing: [],
            filedDocuments,
            closed: true,
            marker,
          },
        };
      },
    },
  },
];
