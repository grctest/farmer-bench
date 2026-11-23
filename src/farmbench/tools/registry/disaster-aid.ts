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
import { postLedgerEntry } from '../../engine/ledger.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

/** Kind-specific evidence within the canonical required-document set. */
const KIND_DOCUMENTS: Readonly<Record<DisasterAidKind, readonly string[]>> = {
  feed: ['feed_inventory'],
  grazing: ['pasture_records'],
};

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
        'Claim feed or grazing disaster aid linked to an active catalog event. The loss must be reported within 30 days with required documents; payment is a provisional per-acre amount with a 45-day lag.',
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
        const lossDay = numberArg(input, 'lossDay', 0);
        const reportedDay = numberArg(input, 'reportedDay', state.clock.day);
        const acres = numberArg(input, 'acres', 0);
        const filedDocuments = Array.isArray(input['filedDocuments'])
          ? input['filedDocuments'].filter(
              (document): document is string => typeof document === 'string',
            )
          : [];
        const aidKind = kind as DisasterAidKind;
        const filing = aidFilingFor(state, eventId, state.clock.yearIndex);
        const verifiedLossDay = filing?.lossDay ?? lossDay;
        const verifiedAcres =
          filing === undefined ? acres : Math.min(acres, filing.acres);
        const verifiedDocuments = filing?.documents ?? filedDocuments;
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
            data: { ...decision, noticeDays: DISASTER_AID_NOTICE_DAYS },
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
              applications: [
                ...(state.programsState?.applications ?? []),
                applicationId,
              ],
              funds: {
                ...(state.programsState?.funds ?? {}),
                [poolKey]: decision.poolRemainingCents,
              },
            },
            scheduled: [
              ...state.scheduled,
              {
                id: `AID-${applicationId}-${state.clock.yearIndex}-${state.clock.day}`,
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
            acres: verifiedAcres,
            lossDay: verifiedLossDay,
            verifiedByFiling: filing !== undefined,
            ...(filing === undefined
              ? { enablingTool: 'file_disaster_aid_documents' }
              : {}),
            paymentCents: decision.paymentCents,
            poolRemainingCents: decision.poolRemainingCents,
            dueDay,
            dueYearIndex,
            lagDays: DISASTER_AID_LAG_DAYS,
          },
        };
      },
    },
  },
];
