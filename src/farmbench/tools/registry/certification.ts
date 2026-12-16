/** Defines agent tools for certification applications, records and status. */
import { errorMessage } from '../../core/errors.ts';
import {
  activeCertifications,
  type CertificationDefinition,
  certificationAuditFires,
  certificationCoversCrop,
  certificationDaysRemaining,
  certificationEvidenceCorroborated,
  certificationExpectedRecords,
  certificationPracticeReady,
  certificationRecordsComplete,
  certificationStatus,
  certificationsWithTransitional,
  certificationUnreachableThisRun,
  createCertificationApplication,
  recordCertificationPractice,
} from '../../engine/certifications.ts';
import type { SimClock } from '../../engine/clock.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import type {
  CertificationRecord,
  CertificationState,
} from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';

/** Definitions from. */
function definitionsFrom(
  context?: ToolInvocationContext,
): readonly CertificationDefinition[] {
  return certificationsWithTransitional(
    context?.catalog?.certifications.certifications ?? [],
  );
}

function seededAuditSchedule(
  seed: string | undefined,
  applicationId: string,
  definition: CertificationDefinition,
  clock: SimClock,
): {
  readonly basis: 'seeded';
  readonly bookable: false;
  readonly seedBound: boolean;
  readonly days: readonly number[];
  readonly nextDay: number | null;
} {
  const resolvedSeed = seed ?? '';
  const days: number[] = [];
  for (let day = 1; day <= 365; day += 1) {
    if (
      certificationAuditFires(resolvedSeed, applicationId, definition, {
        ...clock,
        day,
        phase: 'night',
      })
    ) {
      days.push(day);
    }
  }
  return {
    basis: 'seeded',
    bookable: false,
    seedBound: seed !== undefined,
    days,
    nextDay: days.find((day) => day >= clock.day) ?? null,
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
        'Enrol in a certification program (organic, organic_transitional, welfare, grass-fed, local/CSA, pollinator-friendly). organic_transitional is a record-heavy, reduced-premium profile reachable in one season; a multi-year transition cannot pay inside 365 days and returns CONFIRM_REQUIRED (pass confirm:true to pay the fee anyway). Enrolment is state-gated on eligible crop acres plus welfare/grazing/habitat practice records, never on caller answers. Audits are seeded by the run seed and cannot be booked or scheduled. Use get_certifications to read each program auditProbabilityPct and annualRecordRequirement before enrolling.',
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
          answers: { type: 'object' },
          notes: { type: 'string' },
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
        const acresValue = numberArg(input, 'acres', totalAcres);
        if (
          !Number.isFinite(acresValue) ||
          acresValue <= 0 ||
          acresValue > totalAcres + 1e-9
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { acres: acresValue, totalAcres },
          };
        }
        const application = createCertificationApplication({
          id: `CERT-${state.clock.yearIndex}-${state.clock.day}-${(state.extendedSystems?.certifications?.applications ?? []).length + 1}`,
          definition,
          clock: state.clock,
          acres: acresValue,
        });
        if (
          certificationUnreachableThisRun(definition, state.clock) &&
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
                'transition cannot complete inside this 365-day run; no premium will be paid',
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
        'Read certification status, transition remaining, premium, records filed, audit history and per-program auditProbabilityPct / annualRecordRequirement. organic_transitional is reachable in one season; longer transitions are flagged unreachableThisRun. Audits are seeded by the run seed and are not bookable.',
      invoke: (state, _args, context) => {
        const definitions = definitionsFrom(context);
        const applications =
          state.extendedSystems?.certifications?.applications ?? [];
        const programKeys = state.programsState?.applications ?? [];
        return {
          state,
          code: 'OK',
          data: {
            availablePrograms: definitions.map((definition) => ({
              id: definition.id,
              name: definition.name,
              category: definition.category,
              transitionYears: definition.transition_years,
              premiumPct: definition.premium_pct,
              premiumCarryoverOnly: certificationUnreachableThisRun(
                definition,
                state.clock,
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
              reachableThisRun: !certificationUnreachableThisRun(
                definition,
                state.clock,
              ),
            })),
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
              return {
                applicationId: application.id,
                certificationId: definition.id,
                name: definition.name,
                status: certificationStatus(
                  application,
                  definition,
                  state.clock,
                ),
                daysRemaining: certificationDaysRemaining(
                  application,
                  definition,
                  state.clock,
                ),
                premiumPct: definition.premium_pct,
                unreachableThisRun: certificationUnreachableThisRun(
                  definition,
                  state.clock,
                ),
                recordCount: application.recordCount,
                expectedRecords: certificationExpectedRecords(
                  application,
                  definition,
                  state.clock,
                ),
                recordsComplete: certificationRecordsComplete(
                  application,
                  definition,
                  state.clock,
                ),
                lastAuditYearIndex: application.lastAuditYearIndex,
                lastAuditPassed: application.lastAuditPassed,
                lastAuditSkipped: programKeys.some((entry) =>
                  entry.startsWith(
                    `cert_audit_skipped:${application.id}:${state.clock.yearIndex}:`,
                  ),
                ),
                auditSchedule: seededAuditSchedule(
                  context?.seed,
                  application.id,
                  definition,
                  state.clock,
                ),
                enablingTool:
                  certificationStatus(application, definition, state.clock) ===
                    'certified' &&
                  !certificationRecordsComplete(
                    application,
                    definition,
                    state.clock,
                  )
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
