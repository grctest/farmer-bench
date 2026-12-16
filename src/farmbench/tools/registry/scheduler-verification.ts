/** Priced downstream response to a missing operations-log record. */
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  MISSING_RECORD_REWORK_HOURS,
  missingRecordCostCents,
} from '../../engine/operations-log.ts';
import type { FarmState } from '../../engine/state/types.ts';
import type { VerificationOutcome } from '../../engine/verification.ts';

// @lat: [[scheduler#Work scheduling#Scheduler verification and missing-record pricing#Missing-record findings]]
/** Count of `missing_record:` reasons in one verification outcome. */
export function missingRecordFindings(outcome: VerificationOutcome): number {
  return outcome.reasons.filter((reason) =>
    reason.startsWith('missing_record:'),
  ).length;
}

/**
 * Books the bounded published re-filing cost and the owner's rework hours.
 * The price is independent of check kind and of whether the operator is hired:
 * an unpapered pass costs the same to put right for an owner and a employee.
 */
export function priceMissingRecord(
  state: FarmState,
  findings: number,
): {
  readonly state: FarmState;
  readonly costCents: number;
  readonly reworkHours: number;
} {
  const costCents = missingRecordCostCents(findings);
  const reworkHours =
    costCents === 0
      ? 0
      : Math.min(Math.floor(findings), 2) * MISSING_RECORD_REWORK_HOURS;
  if (costCents === 0) {
    return { state, costCents, reworkHours };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Re-filing missing field record',
    [
      { accountId: 'labor', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const wellbeing = state.extendedSystems?.wellbeing;
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...(state.extendedSystems ?? {}),
        ...(wellbeing === undefined
          ? {}
          : {
              wellbeing: {
                ...wellbeing,
                workedHoursToday: Math.min(
                  24,
                  (wellbeing.workedHoursToday ?? 0) + reworkHours,
                ),
              },
            }),
      },
    },
    costCents,
    reworkHours,
  };
}
