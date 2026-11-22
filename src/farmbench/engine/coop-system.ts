/** Settles cooperative patronage distributions and related member obligations. */
import type { SimClock } from './clock.ts';
import { coopFailureExposure } from './coop.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

/** Calculates a member?s cooperative patronage distribution from eligible business. */
export function coopPatronageCents(
  netIncomeCents: number,
  patronageRate: number,
): number {
  return Math.max(0, Math.round(netIncomeCents * patronageRate));
}

/** Estimates the member loss caused by cooperative failure. */
export function coopFailureLossCents(equityCents: number): number {
  return equityCents;
}

/** Scheduled-item kind for a pending co-op capital call. */
export const COOP_CAPITAL_CALL_KIND = 'coop_capital_call';

/** Prefix flagging a co-op failure event for a crop year. */
export const COOP_FAILURE_PREFIX = 'coop_failure:';

/** Prefix marking a written-down co-op failure. */
export const COOP_FAILURE_WRITTEN_PREFIX = 'coop_failure_written:';

/** Replaces the applications list while preserving the funds seam. */
function withApplications(
  state: FarmState,
  applications: readonly string[],
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [...applications],
      funds: state.programsState?.funds ?? {},
    },
  };
}

// @lat: [[community-welfare#Community and welfare#Cooperatives]]
/** Settles scheduled co-op capital calls as cash into co-op equity. */
export function settleDueCoopCapitalCalls(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const due = state.scheduled.filter(
    (item) =>
      item.kind === COOP_CAPITAL_CALL_KIND &&
      (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
      item.dueDay === clock.day &&
      (item.amountCents ?? 0) > 0,
  );
  if (due.length === 0) return state;
  const coop = state.extendedSystems?.coop;
  if (coop === undefined) return state;
  let next = state;
  for (const item of due) {
    const callCents = item.amountCents ?? 0;
    const deferralKey = `coop_call_deferrals:${item.id}`;
    const deferrals = next.programsState?.funds?.[deferralKey] ?? 0;
    if (next.finance.cashCents < callCents && deferrals < 3) {
      const shiftedDay = Math.min(365, clock.day + 7);
      next = {
        ...next,
        scheduled: next.scheduled.map((scheduledItem) =>
          scheduledItem.id === item.id
            ? { ...scheduledItem, dueDay: shiftedDay }
            : scheduledItem,
        ),
        programsState: {
          applications: next.programsState?.applications ?? [],
          funds: {
            ...(next.programsState?.funds ?? {}),
            [deferralKey]: deferrals + 1,
          },
        },
        notices: [
          ...next.notices,
          {
            id: `NOTICE-COOP-CALL-DEFERRED-${item.id}-${deferrals}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'COOP_CAPITAL_CALL_DEFERRED',
            message: `Co-op capital call ${item.id} deferred to day ${shiftedDay}: insufficient cash`,
          },
        ],
      };
      continue;
    }
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Co-op capital call ${item.id}`,
      [
        {
          accountId: 'coop_equity',
          direction: 'debit',
          amountCents: callCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: callCents,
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
      scheduled: next.scheduled.filter(
        (scheduledItem) => scheduledItem.id !== item.id,
      ),
      extendedSystems: {
        ...next.extendedSystems,
        coop: {
          ...coop,
          equityCents: coop.equityCents + callCents,
          capitalCallCents: (coop.capitalCallCents ?? 0) + callCents,
        },
      },
      notices: [
        ...next.notices,
        {
          id: `NOTICE-COOP-CAPITAL-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COOP_CAPITAL_CALL',
          message: `Co-op capital call posted: ${callCents}c`,
        },
      ],
    };
  }
  return next;
}

/** Writes down co-op equity on a recorded failure event plus a loss notice. */
export function writeDownCoopFailure(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const coop = state.extendedSystems?.coop;
  if (coop === undefined || coop.equityCents <= 0) return state;
  const applications = state.programsState?.applications ?? [];
  const failures = applications.filter(
    (entry) =>
      entry.startsWith(COOP_FAILURE_PREFIX) &&
      entry === `${COOP_FAILURE_PREFIX}${clock.yearIndex}`,
  );
  if (failures.length === 0) return state;
  const writtenKey = `${COOP_FAILURE_WRITTEN_PREFIX}${clock.yearIndex}`;
  if (applications.includes(writtenKey)) return state;
  const exposure = coopFailureExposure({
    equityCents: coop.equityCents,
    unpaidCheckCents:
      state.programsState?.funds?.[`coop_unpaid_check_${clock.yearIndex}`] ?? 0,
  });
  // The ledger asset is the source of truth for what is actually at risk. A
  // capital call can already be booked there before state equity catches up,
  // so clear the whole balance; otherwise a stale coop_equity asset survives
  // the failure and inflates NAV.
  const writeDownCents = Math.max(
    0,
    accountBalanceCents(state.ledger, 'coop_equity'),
  );
  const ledger =
    writeDownCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Co-op failure write-down (${clock.yearIndex})`,
          [
            {
              accountId: 'losses',
              direction: 'debit',
              amountCents: writeDownCents,
            },
            {
              accountId: 'coop_equity',
              direction: 'credit',
              amountCents: writeDownCents,
            },
          ],
        )
      : state.ledger;
  const next: FarmState = {
    ...state,
    ledger,
    notices: [
      ...state.notices,
      {
        id: `NOTICE-COOP-FAILURE-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'COOP_FAILURE',
        message: `Co-op failure: ${writeDownCents}c written down (exposure ${exposure.totalExposureCents}c, unpaid checks ${exposure.unpaidCheckExposedCents}c)`,
      },
    ],
  };
  return {
    ...withApplications(next, [...applications, writtenKey]),
    extendedSystems: {
      ...next.extendedSystems,
      coop: { ...coop, equityCents: 0 },
    },
  };
}
