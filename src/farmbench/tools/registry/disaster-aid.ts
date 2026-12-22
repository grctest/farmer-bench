/** Agent tools for event-linked feed and grazing disaster aid. */
import { errorMessage } from '../../core/errors.ts';
import {
  aidFilingFor,
  DISASTER_AID_KINDS,
  DISASTER_AID_LAG_DAYS,
  DISASTER_AID_NOTICE_DAYS,
  DISASTER_AID_POOLS_CENTS,
  type DisasterAidKind,
  evaluateDisasterAid,
  farmAcreageForAid,
  REQUIRED_AID_DOCUMENTS,
} from '../../engine/disaster-aid.ts';
import { insuranceForceMajeurePolicyText } from '../../engine/insurance-engine.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import { cropPolicyActiveFor } from '../../engine/insurance-engine.ts';
import { parseAcreageReportKey } from '../../engine/programs.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Machinery and operations tools]]
/** Kind-specific evidence within the canonical required-document set. */
const KIND_DOCUMENTS: Readonly<Record<DisasterAidKind, readonly string[]>> = {
  feed: ['feed_inventory'],
  grazing: ['pasture_records'],
};

/** A shared eligibility prerequisite and the tool that clears it. */
export interface DisasterPrerequisite {
  readonly code: 'DISASTER_PREREQUISITE_MISSING';
  readonly enablingTool: 'file_acreage_report' | 'enroll_insurance';
  readonly reason: string;
}

/**
 * The single eligibility policy shared by `apply_grant` and
 * `claim_disaster_aid`: an acreage report and active crop insurance are both
 * required before any disaster pool can pay.
 */
export function disasterProgramPrerequisites(
  state: FarmState,
): readonly DisasterPrerequisite[] {
  const applications = state.programsState?.applications ?? [];
  const missing: DisasterPrerequisite[] = [];
  if (
    !applications.some(
      (application) =>
        parseAcreageReportKey(application)?.yearIndex === state.clock.yearIndex,
    )
  ) {
    missing.push({
      code: 'DISASTER_PREREQUISITE_MISSING',
      enablingTool: 'file_acreage_report',
      reason: 'a filed acreage report is required for the crop year',
    });
  }
  // A mere policy record is not coverage: the same active-policy authority the
  // lender covenant uses rejects cancelled, settled, lapsed and wrong-year rows.
  if (!cropPolicyActiveFor(state)) {
    missing.push({
      code: 'DISASTER_PREREQUISITE_MISSING',
      enablingTool: 'enroll_insurance',
      reason: 'active crop insurance is required for disaster aid',
    });
  }
  return missing;
}

/** Stable per-event key that prevents duplicate disaster claims in one year. */
export function disasterAidDedupeKey(
  eventId: string,
  yearIndex: number,
): string {
  return `disaster_aid:${encodeURIComponent(eventId)}:${yearIndex}`;
}

/** Shared disaster-aid tool entries constant used across registry construction. */
export const disasterAidToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 59.95,
    tool: {
      name: 'claim_disaster_aid',
      domain: 'programs',
      action: 'claim_disaster_aid',
      phase: 'M/A/E',
      description:
        'Claim feed or grazing disaster aid linked to an active catalog event. The same prerequisites as apply_grant apply: a filed acreage report (file_acreage_report) and active crop insurance (enroll_insurance). The loss must be reported within 30 days with required documents; one claim per event and year; payment is a provisional per-acre amount with a 45-day lag.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const kind = stringArg(input, 'kind');
        if (!(DISASTER_AID_KINDS as readonly string[]).includes(kind)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind, allowed: [...DISASTER_AID_KINDS] },
          };
        }
        const eventId = stringArg(input, 'eventId');
        const fieldId = stringArgAny(input, 'fieldId', 'field', 'field_id');
        const field =
          fieldId.length === 0
            ? undefined
            : state.fields.find((candidate) => candidate.id === fieldId);
        if (fieldId.length > 0 && field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const lossDay = numberArg(input, 'lossDay', 0);
        // The clock owns the report day; a caller value is echoed, never used.
        const reportedDay = state.clock.day;
        const acres = numberArg(input, 'acres', 0);
        const filedDocuments = Array.isArray(input['filedDocuments'])
          ? input['filedDocuments'].filter(
              (document): document is string => typeof document === 'string',
            )
          : [];
        const aidKind = kind as DisasterAidKind;
        const filing = aidFilingFor(state, eventId, state.clock.yearIndex);
        if (filing === undefined) {
          return {
            state,
            code: 'NO_FILING',
            data: {
              eventId,
              enablingTool: 'file_disaster_aid_documents',
              forceMajeurePolicy: insuranceForceMajeurePolicyText(),
              ignoredArgs: [
                ...(input['reportedDay'] === undefined ? [] : ['reportedDay']),
                ...(numberArg(input, 'lossDay', 0) !== 0 ? ['lossDay'] : []),
                ...(numberArg(input, 'acres', 0) !== 0 ? ['acres'] : []),
              ],
            },
          };
        }
        const prerequisites = disasterProgramPrerequisites(state);
        const verifiedLossDay = filing?.lossDay ?? lossDay;
        const verifiedAcres = Math.min(
          acres,
          filing?.acres ?? Number.POSITIVE_INFINITY,
          field?.acres ?? Number.POSITIVE_INFINITY,
        );
        const verifiedDocuments = filing?.documents ?? [
          ...REQUIRED_AID_DOCUMENTS,
        ];
        const ignoredArgs = [
          ...(input['reportedDay'] === undefined ? [] : ['reportedDay']),
          ...(input['lossDay'] !== undefined && lossDay !== verifiedLossDay
            ? ['lossDay']
            : []),
          ...(filedDocuments.length > 0 ? ['filedDocuments'] : []),
        ];
        const requiredDocuments = REQUIRED_AID_DOCUMENTS.filter(
          (documentId) =>
            documentId === 'loss_evidence' ||
            KIND_DOCUMENTS[aidKind].includes(documentId),
        );
        const applicationId = `${aidKind}_disaster`;
        const poolKey = applicationId;
        const poolRemaining =
          state.programsState?.funds[poolKey] ??
          DISASTER_AID_POOLS_CENTS[aidKind];
        let decision: ReturnType<typeof evaluateDisasterAid>;
        try {
          decision = evaluateDisasterAid(
            state,
            {
              kind: aidKind,
              eventId,
              lossDay: verifiedLossDay,
              reportedDay,
              acres: verifiedAcres,
              maxAcres: farmAcreageForAid(state),
              fieldId: fieldId.length === 0 ? undefined : fieldId,
              filedDocuments: verifiedDocuments,
              requiredDocuments,
            },
            poolRemaining,
          );
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        if (!decision.eligible) {
          if (decision.code === 'NO_FILING') {
            return {
              state,
              code: 'NO_LOSS_RECORD',
              data: {
                kind: aidKind,
                eventId,
                fieldId: fieldId.length === 0 ? null : fieldId,
                reason:
                  'a state-backed loss filing is required before claiming aid',
                enablingTool: 'file_disaster_aid_documents',
              },
            };
          }
          if (decision.code === 'RECOVERY_CAP_EXCEEDED') {
            return {
              state,
              code: 'CLAIM_DENIED',
              data: {
                kind: aidKind,
                eventId,
                fieldId: fieldId.length === 0 ? null : fieldId,
                reason:
                  'prior recoveries exhaust the cap for this event, field and year',
                recoveryCapCents: decision.recoveryCapCents ?? 0,
                priorRecoveryCents: decision.priorRecoveryCents ?? 0,
              },
            };
          }
          return {
            state,
            code:
              decision.code === 'LATE_NOTICE'
                ? 'DEADLINE_PASSED'
                : decision.code === 'MISSING_DOCUMENT'
                  ? 'MISSING_DOCUMENT'
                  : decision.code === 'FUNDS_EXHAUSTED'
                    ? 'FUNDS_EXHAUSTED'
                    : 'VALIDATION_ERROR',
            data: {
              ...decision,
              noticeDays: DISASTER_AID_NOTICE_DAYS,
              forceMajeurePolicy: insuranceForceMajeurePolicyText(),
            },
          };
        }
        if (prerequisites.length > 0) {
          return {
            state,
            code: 'DISASTER_PREREQUISITE_MISSING',
            data: {
              kind: aidKind,
              eventId,
              fieldId: fieldId.length === 0 ? null : fieldId,
              missing: prerequisites,
              enablingTool: prerequisites[0]?.enablingTool,
            },
          };
        }
        const dedupeKey = disasterAidDedupeKey(eventId, state.clock.yearIndex);
        const applications = state.programsState?.applications ?? [];
        if (applications.includes(dedupeKey)) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: { dedupeKey, kind: aidKind, eventId, fieldId },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Disaster aid ${applicationId} linked to ${eventId}`,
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
        const dueYearIndex =
          state.clock.yearIndex + Math.floor((decision.dueDay - 1) / 365);
        const dueDay = ((decision.dueDay - 1) % 365) + 1;
        return {
          state: {
            ...state,
            ledger,
            programsState: {
              applications: [...applications, applicationId, dedupeKey],
              funds: {
                ...(state.programsState?.funds ?? {}),
                [poolKey]: decision.poolRemainingCents,
                ...(decision.recoveryKey === undefined
                  ? {}
                  : {
                      [decision.recoveryKey]:
                        (decision.priorRecoveryCents ?? 0) +
                        decision.paymentCents,
                    }),
              },
            },
            scheduled: [
              ...state.scheduled,
              {
                id: `AID-${dedupeKey}`,
                dueDay,
                dueYearIndex,
                kind: 'grant_payment',
                amountCents: decision.paymentCents,
                productId: applicationId,
                quantity: acres,
                unit: 'acre',
              },
            ],
          },
          code: 'OK',
          data: {
            kind: aidKind,
            eventId,
            fieldId: fieldId.length === 0 ? null : fieldId,
            dedupeKey,
            acres: verifiedAcres,
            lossDay: verifiedLossDay,
            reportedDay,
            filedDay: decision.filedDay ?? reportedDay,
            verifiedByFiling: filing !== undefined,
            ignoredArgs,
            paymentCents: decision.paymentCents,
            poolRemainingCents: decision.poolRemainingCents,
            recoveryKey: decision.recoveryKey ?? null,
            recoveryCapCents: decision.recoveryCapCents ?? 0,
            priorRecoveryCents: decision.priorRecoveryCents ?? 0,
            dueDay,
            dueYearIndex,
            lagDays: DISASTER_AID_LAG_DAYS,
            forceMajeurePolicy: insuranceForceMajeurePolicyText(),
          },
        };
      },
    },
  },
];
