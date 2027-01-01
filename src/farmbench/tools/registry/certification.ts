/** Defines agent tools for certification applications, records and status. */
import { errorMessage } from '../../core/errors.ts';
import {
  activeCertifications,
  CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
  CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
  type CertificationDefinition,
  type CertificationSaleOutcome,
  certificationAuditOutcomeKey,
  certificationCoversCrop,
  certificationDaysRemaining,
  certificationEligibleAcres,
  certificationEvidenceCorroborated,
  certificationEvidenceDuplicate,
  certificationExpectedRecords,
  certificationPracticeReady,
  certificationPremiumValueUsed,
  certificationRecordsComplete,
  certificationStatus,
  certificationsWithTransitional,
  certificationUnreachableThisRun,
  createCertificationApplication,
  isLivestockProductCertification,
  recordCertificationPractice,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import type { SimClock } from '../../engine/clock.ts';
import { recordViolation } from '../../engine/compliance.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import type {
  CertificationRecord,
  CertificationState,
  FarmState,
} from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';

/**
 * Certification definitions from the run catalog with the one-season
 * transitional fallback applied. Purpose: every enrollment and sale path must
 * read the same definition list so a claim accepted at enrollment settles at
 * the same premium and record gate.
 */
export function certificationDefinitionsFor(
  context?: ToolInvocationContext,
): readonly CertificationDefinition[] {
  return certificationsWithTransitional(
    context?.catalog?.certifications.certifications ?? [],
  );
}

/** Definitions from. */
function definitionsFrom(
  context?: ToolInvocationContext,
): readonly CertificationDefinition[] {
  return certificationDefinitionsFor(context);
}

/**
 * Resolves the certification premium for one sale at any outlet using the same
 * definition list as enrolment. Purpose: every crop outlet must run the same
 * records gate, seeded audit, suspension and value-cap ledger, so a sale that
 * bypasses the resolver never quietly skips the premium or the audit.
 */
export function resolveCertificationAtOutlet(input: {
  readonly state: FarmState;
  readonly context?: ToolInvocationContext;
  readonly cropId: string;
  readonly saleUnits?: number;
  readonly saleValueCents?: number;
  readonly outletCertification?: string;
  readonly processorOutlet?: boolean;
}): CertificationSaleOutcome {
  return resolveCertificationSale({
    state: input.state,
    definitions: certificationDefinitionsFor(input.context),
    cropId: input.cropId,
    seed:
      typeof input.context?.seed === 'string'
        ? input.context.seed
        : 'farmbench',
    clock: input.state.clock,
    ...(input.saleUnits === undefined ? {} : { saleUnits: input.saleUnits }),
    ...(input.saleValueCents === undefined
      ? {}
      : { saleValueCents: input.saleValueCents }),
    ...(input.outletCertification === undefined
      ? {}
      : { outletCertification: input.outletCertification }),
    ...(input.processorOutlet === undefined
      ? {}
      : { processorOutlet: input.processorOutlet }),
    recordViolation,
  });
}

/**
 * Run-horizon authority for certification reachability: the session's
 * absolute horizon when present, otherwise the persisted run config horizon.
 */
function certificationHorizon(
  state: FarmState,
  context?: ToolInvocationContext,
): {
  readonly horizonEndAbsoluteDay?: number | null;
  readonly runHorizonDays?: number;
} {
  return {
    ...(context?.horizonEndAbsoluteDay === undefined
      ? {}
      : { horizonEndAbsoluteDay: context.horizonEndAbsoluteDay }),
    ...(state.runConfig?.runHorizonDays === undefined
      ? {}
      : { runHorizonDays: state.runConfig.runHorizonDays }),
  };
}

/**
 * Public sale-result fields for one certification resolution. Purpose: every
 * outlet surfaces the paid premium, the withheld reason, enrolled acres and
 * the annual value-cap proration basis with the same field names, so an agent
 * can reconcile a capped premium from any sale receipt.
 */
export function certificationOutletResultFields(
  outcome: CertificationSaleOutcome,
): Record<string, unknown> {
  return {
    ...(outcome.premiumPct > 0
      ? { certificationPremiumPct: outcome.premiumPct }
      : {}),
    ...(outcome.fraudCaught ? { certificationFraudCaught: true } : {}),
    enrolledAcres: outcome.enrolledAcres,
    certificationSaleUnits: outcome.saleUnits,
    certificationProrationBasis: outcome.prorationBasis,
    certificationAnnualValueCapCents: outcome.annualEligibleValueCents,
    certificationEligibleSaleValueCents: outcome.eligibleSaleValueCents,
    ...(outcome.premiumWithheldReason === null
      ? {}
      : {
          premiumWithheldReason: outcome.premiumWithheldReason,
          recordsIncompleteApplicationIds:
            outcome.recordsIncompleteApplicationIds,
          suspendedApplicationIds: outcome.suspendedApplicationIds,
          enablingTool:
            outcome.suspendedApplicationIds.length > 0
              ? 'reinstate_certification'
              : 'log_certification_record',
        }),
  };
}

/**
 * Published audit posture only. The firing days are deliberately NOT exposed:
 * the audit is seeded, and publishing its calendar lets an agent time record
 * filings to the exact draw. Only the declared probability and the fact that
 * the schedule is seed-bound and not bookable are safe to reveal.
 */
function seededAuditSchedule(
  seed: string | undefined,
  _applicationId: string,
  definition: CertificationDefinition,
  _clock: SimClock,
): {
  readonly basis: 'seeded';
  readonly bookable: false;
  readonly seedBound: boolean;
  readonly auditProbabilityPct: number;
} {
  return {
    basis: 'seeded',
    bookable: false,
    seedBound: seed !== undefined,
    auditProbabilityPct: definition.audit_probability_pct,
  };
}

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Compliance, certification, and documents]]
// @lat: [[compliance-trade#Compliance and trade integrity#Finance, certification and program authority]]
/** Shared certification tool entries constant used across certification calculations. */
export const certificationToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 75,
    tool: {
      name: 'apply_certification',
      domain: 'certification',
      action: 'apply_certification',
      phase: 'M/A/E',
      description:
        'Enrol in a certification program by catalog id: organic, organic_transitional, welfare_certified, grass_fed, local_csa, pollinator_friendly. organic_transitional is a record-heavy, reduced-premium profile reachable in one season; a multi-year transition that cannot finish inside the run horizon returns CONFIRM_REQUIRED (pass confirm:true to pay the fee anyway). Enrolment is state-gated on eligible crop acres plus welfare/grazing/habitat practice records, never on caller answers; livestock-product programs (welfare_certified, grass_fed) are priced on the whole eligible acreage. Audits are seeded by the run seed and cannot be booked or scheduled. Use get_certifications to read each program auditProbabilityPct and annualRecordRequirement before enrolling.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          certification: { type: 'string' },
          certificationId: { type: 'string' },
          certification_id: { type: 'string' },
          program: { type: 'string' },
          acres: { type: 'number', exclusiveMinimum: 0 },
          confirm: { type: 'boolean' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const certificationId = stringArgAny(
          input,
          'certification',
          'certificationId',
          'certification_id',
          'program',
        );
        const definition = definitionsFrom(context).find(
          (candidate) => candidate.id === certificationId,
        );
        if (definition === undefined) {
          return {
            state,
            code: 'UNKNOWN_CERTIFICATION',
            data: { certificationId },
          };
        }
        const existing = (
          state.extendedSystems?.certifications?.applications ?? []
        ).find(
          (application) =>
            application.certificationId === certificationId &&
            certificationStatus(application, definition, state.clock) !==
              'expired',
        );
        if (existing !== undefined) {
          return {
            state,
            code: 'ALREADY_ENROLLED',
            data: { certificationId, applicationId: existing.id },
          };
        }
        const totalAcres = state.fields.reduce(
          (total, field) => total + field.acres,
          0,
        );
        // Enrolment acres derive from covered-crop acreage, not the farm
        // total, so a caller cannot inflate the premium cap with ineligible
        // land or shrink the fee by under-declaring. An ineligible farm (zero
        // covered acres) keeps the farm-wide bound here and is refused by the
        // practice gate below.
        const eligibleAcres = certificationEligibleAcres(definition, state);
        const acreBound = eligibleAcres > 0 ? eligibleAcres : totalAcres;
        const acresValue = numberArg(input, 'acres', acreBound);
        if (
          !Number.isFinite(acresValue) ||
          acresValue <= 0 ||
          acresValue > acreBound + 1e-9
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { acres: acresValue, eligibleAcres, totalAcres },
          };
        }
        // Livestock-product certifications pay an uncapped share of the whole
        // farm's livestock output, so the fee is charged on the whole eligible
        // acreage: a caller cannot shrink the fee by enrolling a smaller slice.
        const billingAcres = isLivestockProductCertification(definition)
          ? acreBound
          : acresValue;
        const application = createCertificationApplication({
          id: `CERT-${state.clock.yearIndex}-${state.clock.day}-${(state.extendedSystems?.certifications?.applications ?? []).length + 1}`,
          definition,
          clock: state.clock,
          acres: billingAcres,
        });
        if (
          certificationUnreachableThisRun(
            definition,
            state.clock,
            certificationHorizon(state, context),
          ) &&
          input['confirm'] !== true
        ) {
          return {
            state,
            code: 'CONFIRM_REQUIRED',
            data: {
              certificationId: definition.id,
              unreachableThisRun: true,
              daysRemaining: certificationDaysRemaining(
                application,
                definition,
                state.clock,
              ),
              reason:
                'transition cannot complete inside this run; no premium will be paid',
              feeCents: application.feeCents,
            },
          };
        }
        const practice = certificationPracticeReady(definition, state);
        if (!practice.ready) {
          return {
            state,
            code: 'FIELD_PRACTICE_INELIGIBLE',
            data: { certificationId: definition.id, reason: practice.reason },
          };
        }
        if (state.finance.cashCents < application.feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: application.feeCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Certification fee: ${definition.name}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: application.feeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: application.feeCents,
            },
          ],
        );
        const certifications: CertificationState = {
          applications: [
            ...(state.extendedSystems?.certifications?.applications ?? []),
            application,
          ],
        };
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            extendedSystems: { ...state.extendedSystems, certifications },
          },
          code: 'OK',
          data: {
            applicationId: application.id,
            certificationId: definition.id,
            name: definition.name,
            acres: application.acres,
            feeCents: application.feeCents,
            transitionYears: definition.transition_years,
            daysRemaining: certificationDaysRemaining(
              application,
              definition,
              state.clock,
            ),
            premiumPct: definition.premium_pct,
            annualRecordRequirement: definition.annual_record_requirement,
            expectedRecords: certificationExpectedRecords(
              application,
              definition,
              state.clock,
            ),
          },
        };
      },
    },
  },
  {
    order: 76,
    tool: {
      name: 'log_certification_record',
      domain: 'certification',
      action: 'log_certification_record',
      phase: 'M/A/E',
      description:
        'File a dated compliance record for an enrolled certification, backed by a completed field/herd operation (fieldId or herdId, kind, day, yearIndex). Bare counters do not count as evidence: a seeded audit checks records with real work references, and a certified claim without them risks a fraud finding, fine and suspension.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          applicationId: { type: 'string' },
          application_id: { type: 'string' },
          id: { type: 'string' },
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          herdId: { type: 'string' },
          herd_id: { type: 'string' },
          kind: { type: 'string' },
          recordKind: { type: 'string' },
          record_kind: { type: 'string' },
          day: { type: 'integer', minimum: 1, maximum: 365 },
          yearIndex: { type: 'integer', minimum: 0 },
          year_index: { type: 'integer', minimum: 0 },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const applicationId = stringArgAny(
          input,
          'applicationId',
          'application_id',
          'id',
        );
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const kind = stringArgAny(input, 'kind', 'recordKind', 'record_kind');
        const day = numberArg(input, 'day', state.clock.day);
        const yearIndex = numberArg(
          input,
          'yearIndex',
          numberArg(input, 'year_index', state.clock.yearIndex),
        );
        const evidence: CertificationRecord | undefined =
          (fieldId.length > 0 || herdId.length > 0) && kind.length > 0
            ? {
                ...(fieldId.length > 0 ? { fieldId } : {}),
                ...(herdId.length > 0 ? { herdId } : {}),
                day,
                yearIndex,
                kind,
              }
            : undefined;
        if (evidence === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              applicationId,
              reason:
                'log_certification_record requires fieldId or herdId, kind, day and yearIndex evidence',
            },
          };
        }
        if (
          (fieldId.length > 0 &&
            !state.fields.some((field) => field.id === fieldId)) ||
          (herdId.length > 0 &&
            !state.livestock.some((herd) => herd.id === herdId))
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              applicationId,
              reason: 'fieldId/herdId must reference existing farm work',
            },
          };
        }
        if (!certificationEvidenceCorroborated(state, evidence)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              applicationId,
              reason:
                'evidence must reference completed field/herd work on or before the declared day',
            },
          };
        }
        const existingApplication = (
          state.extendedSystems?.certifications?.applications ?? []
        ).find((candidate) => candidate.id === applicationId);
        if (
          existingApplication !== undefined &&
          certificationEvidenceDuplicate(existingApplication, evidence)
        ) {
          return {
            state,
            code: 'DUPLICATE_RECORD',
            data: {
              applicationId,
              ...(fieldId.length > 0 ? { fieldId } : {}),
              ...(herdId.length > 0 ? { herdId } : {}),
              day,
              yearIndex,
              reason:
                'a dated record for this field/day/year is already on file; one completed work order backs one record',
            },
          };
        }
        try {
          const certifications = recordCertificationPractice(
            state.extendedSystems?.certifications,
            applicationId,
            evidence,
          );
          const application = certifications.applications.find(
            (candidate) => candidate.id === applicationId,
          );
          const definition = definitionsFrom(context).find(
            (candidate) => candidate.id === application?.certificationId,
          );
          const recordsComplete =
            application !== undefined && definition !== undefined
              ? certificationRecordsComplete(
                  application,
                  definition,
                  state.clock,
                )
              : false;
          return {
            state: {
              ...state,
              extendedSystems: { ...state.extendedSystems, certifications },
            },
            code: 'OK',
            data: {
              applicationId,
              recordCount: application?.recordCount ?? 0,
              recordsComplete,
              evidenceFiled: evidence !== undefined,
            },
          };
        } catch (error) {
          return {
            state,
            code: 'UNKNOWN_CERTIFICATION',
            data: { applicationId, message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 77,
    tool: {
      name: 'get_certifications',
      domain: 'certification',
      action: 'get_certifications',
      phase: '*',
      readOnly: true,
      description:
        'Read certification status, enrolled acres, transition remaining, premium, records filed, the annual record due day, audit history and per-program auditProbabilityPct / annualRecordRequirement / premiumValueCapCentsPerAcre. organic_transitional is reachable in one season; transitions longer than the run horizon are flagged unreachableThisRun. Audits are seeded by the run seed and are not bookable.',
      invoke: (state, _args, context) => {
        const definitions = definitionsFrom(context);
        const applications =
          state.extendedSystems?.certifications?.applications ?? [];
        const programKeys = state.programsState?.applications ?? [];
        return {
          state,
          code: 'OK',
          data: {
            availablePrograms: definitions.map((definition) => {
              const practice = certificationPracticeReady(definition, state);
              return {
                id: definition.id,
                name: definition.name,
                category: definition.category,
                transitionYears: definition.transition_years,
                premiumPct: definition.premium_pct,
                premiumCarryoverOnly: certificationUnreachableThisRun(
                  definition,
                  state.clock,
                  certificationHorizon(state, context),
                ),
                feeCentsPerAcre: definition.fee_cents_per_acre,
                auditProbabilityPct: definition.audit_probability_pct,
                annualRecordRequirement: definition.annual_record_requirement,
                // The coverage authority decides which catalog ids can pay, so
                // a livestock program never advertises its feed crops.
                eligibleCrops: definition.crop_ids.filter((cropId) =>
                  certificationCoversCrop(definition, cropId),
                ),
                eligibleProducts: definition.product_ids ?? [],
                eligibleAcres: certificationEligibleAcres(definition, state),
                practiceReady: practice.ready,
                practiceReason: practice.reason,
                reachableThisRun: !certificationUnreachableThisRun(
                  definition,
                  state.clock,
                  certificationHorizon(state, context),
                ),
                // Published annual eligibility bound: crop programs pay the
                // premium on sale value up to this many cents per enrolled acre
                // per crop year; livestock product programs pay the full rate.
                premiumValueCapCentsPerAcre: isLivestockProductCertification(
                  definition,
                )
                  ? null
                  : CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
              };
            }),
            certifications: applications.map((application) => {
              const definition = definitions.find(
                (candidate) => candidate.id === application.certificationId,
              );
              if (definition === undefined) {
                return {
                  applicationId: application.id,
                  definitionMissing: true,
                };
              }
              const lastAuditSkipped = programKeys.some(
                (entry) =>
                  entry.startsWith(
                    `cert_audit_skipped:${application.id}:${state.clock.yearIndex}:`,
                  ) ||
                  entry ===
                    certificationAuditOutcomeKey(
                      application.id,
                      state.clock.yearIndex,
                      false,
                    ),
              );
              const auditOutcome = lastAuditSkipped
                ? 'skipped'
                : application.lastAuditYearIndex !== state.clock.yearIndex
                  ? null
                  : application.lastAuditPassed === true
                    ? 'passed'
                    : 'failed';
              const status = certificationStatus(
                application,
                definition,
                state.clock,
              );
              const recordsComplete = certificationRecordsComplete(
                application,
                definition,
                state.clock,
              );
              const livestock = isLivestockProductCertification(definition);
              const annualEligibleValueCents = livestock
                ? null
                : application.acres *
                  CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE;
              const eligibleValueUsedCents = livestock
                ? 0
                : certificationPremiumValueUsed(
                    state,
                    application.id,
                    state.clock.yearIndex,
                  );
              return {
                applicationId: application.id,
                certificationId: definition.id,
                name: definition.name,
                status,
                daysRemaining: certificationDaysRemaining(
                  application,
                  definition,
                  state.clock,
                ),
                premiumPct: definition.premium_pct,
                unreachableThisRun: certificationUnreachableThisRun(
                  definition,
                  state.clock,
                  certificationHorizon(state, context),
                ),
                acres: application.acres,
                eligibleAcres: certificationEligibleAcres(definition, state),
                feeCentsPaid: application.feeCents,
                annualEligibleValueCents,
                eligibleValueUsedCents,
                eligibleValueRemainingCents:
                  annualEligibleValueCents === null
                    ? null
                    : Math.max(
                        0,
                        annualEligibleValueCents - eligibleValueUsedCents,
                      ),
                recordCount: application.recordCount,
                expectedRecords: certificationExpectedRecords(
                  application,
                  definition,
                  state.clock,
                ),
                recordsComplete,
                recordDueDay: CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
                lastAuditYearIndex: application.lastAuditYearIndex,
                lastAuditPassed: application.lastAuditPassed,
                lastAuditSkipped,
                auditOutcome,
                auditSchedule: seededAuditSchedule(
                  context?.seed,
                  application.id,
                  definition,
                  state.clock,
                ),
                enablingTool:
                  status === 'suspended'
                    ? 'reinstate_certification'
                    : status === 'expired'
                      ? 'apply_certification'
                      : status === 'certified' && !recordsComplete
                        ? 'log_certification_record'
                        : 'get_certifications',
              };
            }),
            active: activeCertifications(
              state.extendedSystems?.certifications,
              definitions,
              state.clock,
            ).map(({ definition }) => definition.id),
          },
        };
      },
    },
  },
];
