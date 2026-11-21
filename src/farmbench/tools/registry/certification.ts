/** Defines agent tools for certification applications, records and status. */
import { errorMessage } from '../../core/errors.ts';

import {
  activeCertifications,
  type CertificationDefinition,
  certificationDaysRemaining,
  certificationExpectedRecords,
  certificationRecordsComplete,
  certificationStatus,
  certificationsWithTransitional,
  certificationUnreachableThisRun,
  createCertificationApplication,
  recordCertificationPractice,
} from '../../engine/certifications.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import type { CertificationState } from '../../engine/state/types.ts';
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

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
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
        'Enrol in a certification program (organic, organic_transitional, welfare, grass-fed, local/CSA, pollinator-friendly). organic_transitional is a record-heavy, reduced-premium profile reachable in one season; other transition years must pass before the premium is paid, and a seeded audit can catch a claim without records.',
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
        if (state.finance.cashCents < application.feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: application.feeCents },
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
        'File a compliance record for an enrolled certification. Records are what a seeded audit checks; a certified claim without them risks a fraud finding, fine and suspension.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const applicationId = stringArgAny(
          input,
          'applicationId',
          'application_id',
          'id',
        );
        try {
          const certifications = recordCertificationPractice(
            state.extendedSystems?.certifications,
            applicationId,
          );
          return {
            state: {
              ...state,
              extendedSystems: { ...state.extendedSystems, certifications },
            },
            code: 'OK',
            data: {
              applicationId,
              recordCount:
                certifications.applications.find(
                  (application) => application.id === applicationId,
                )?.recordCount ?? 0,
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
        'Read certification status, transition remaining, premium, records filed and audit history. organic_transitional is reachable in one season; longer transitions are flagged unreachableThisRun.',
      invoke: (state, _args, context) => {
        const definitions = definitionsFrom(context);
        const applications =
          state.extendedSystems?.certifications?.applications ?? [];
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
              feeCentsPerAcre: definition.fee_cents_per_acre,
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
