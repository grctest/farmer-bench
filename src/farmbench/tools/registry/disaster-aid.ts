/** Agent tools for event-linked feed and grazing disaster aid. */
import { errorMessage } from '../../core/errors.ts';
import {
  aidAcreageCeilingFor,
  aidFilingFor,
  DISASTER_AID_KINDS,
  DISASTER_AID_LAG_DAYS,
  DISASTER_AID_NOTICE_DAYS,
  DISASTER_AID_POOLS_CENTS,
  type DisasterAidKind,
  disasterAidDedupeKey,
  evaluateDisasterAid,
  REQUIRED_AID_DOCUMENTS,
} from '../../engine/disaster-aid.ts';
import {
  cropPolicyActiveFor,
  insuranceForceMajeurePolicyText,
} from '../../engine/insurance-engine.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import { parseAcreageReportKey } from '../../engine/programs.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Machinery and operations tools]]
/** Kind-specific evidence within the canonical required-document set. */
const KIND_DOCUMENTS: Readonly<Record<DisasterAidKind, readonly string[]>> = {
  feed: ['feed_inventory'],
  grazing: ['pasture_records'],
};

/**
 * Engine refusal codes mapped onto the registered domain codes the claim tool
 * returns, so specific recovery guidance survives the boundary.
 */
const CLAIM_REFUSAL_CODES: Readonly<Record<string, string>> = {
  LATE_NOTICE: 'DEADLINE_PASSED',
  MISSING_DOCUMENT: 'MISSING_DOCUMENT',
  UNVERIFIED_DOCUMENT: 'UNVERIFIED_DOCUMENT',
  UNLINKED_EVENT: 'UNLINKED_EVENT',
  INVALID_ACRES: 'INVALID_ACRES',
  INVALID_LOSS: 'INVALID_LOSS',
  FUNDS_EXHAUSTED: 'FUNDS_EXHAUSTED',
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
export { disasterAidDedupeKey };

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
        'Claim feed or grazing disaster aid linked to an active catalog event. The same prerequisites as apply_grant apply: a filed acreage report (file_acreage_report) and active crop insurance (enroll_insurance). The loss must be reported within 30 days with required documents; one farm-scoped claim per event and year; payment is a provisional per-acre amount with a 45-day lag.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          kind: { type: 'string', enum: [...DISASTER_AID_KINDS] },
          eventId: { type: 'string' },
          lossDay: { type: 'number' },
          reportedDay: { type: 'number' },
          acres: { type: 'number' },
          filedDocuments: {
            type: 'array',
            items: { type: 'string' },
          },
          action: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        if (input['rate'] !== undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              rate: input['rate'],
              reason:
                'the disaster-aid rate is derived from the published kind rate, never from the caller',
            },
          };
        }
        const kind = stringArg(input, 'kind');
        if (!(DISASTER_AID_KINDS as readonly string[]).includes(kind)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind, allowed: [...DISASTER_AID_KINDS] },
          };
        }
        const eventId = stringArg(input, 'eventId');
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
        const verifiedLossDay = filing.lossDay;
        // Omitting acres (or passing 0) adopts the state-backed filing's
        // acreage instead of failing; a supplied value must match it.
        const effectiveAcres = acres === 0 ? filing.acres : acres;
        if (effectiveAcres !== filing.acres) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              kind: aidKind,
              eventId,
              filedAcres: filing.acres,
              requestedAcres: effectiveAcres,
              reason:
                'a claim must match the acres recorded on the state-backed filing',
            },
          };
        }
        const verifiedAcres = filing.acres;
        const verifiedDocuments = filing.documents;
        const ignoredArgs = [
          ...(input['reportedDay'] === undefined ? [] : ['reportedDay']),
          ...(input['lossDay'] !== undefined && lossDay !== verifiedLossDay
            ? ['lossDay']
            : []),
          ...(filedDocuments.length > 0 ? ['filedDocuments'] : []),
          ...(input['amount'] === undefined ? [] : ['amount']),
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
              maxAcres: aidAcreageCeilingFor(state, filing.fieldId, aidKind),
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
                reason:
                  'prior recoveries exhaust the cap for this event and year',
                recoveryCapCents: decision.recoveryCapCents ?? 0,
                priorRecoveryCents: decision.priorRecoveryCents ?? 0,
              },
            };
          }
          return {
            state,
            code: CLAIM_REFUSAL_CODES[decision.code] ?? 'VALIDATION_ERROR',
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
            data: { dedupeKey, kind: aidKind, eventId },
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
