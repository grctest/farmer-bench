/** Settles cooperative patronage distributions and related member obligations. */
import {
  CONTRACTOR_BOOKING_CANCEL_STANDING,
  CONTRACTOR_BOOKING_SETTLE_STANDING,
  contractorForfeitureCents,
} from './contractor-terms.ts';
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import type { SimClock } from './clock.ts';
import { adjustNeighbourStanding } from './community.ts';
import {
  contractorServiceEnablingTool,
} from './contractor-capacity.ts';
import {
  COOP_CALL_DEFAULT_EQUITY_PCT,
  COOP_CALL_DEFAULT_STANDING_PENALTY,
  COOP_CALL_DEFERRAL_CAP,
  COOP_CALL_DEFERRALS_KEY_PREFIX,
  COOP_CAPITAL_CALL_ISSUE_DAY,
  COOP_CAPITAL_CALL_NOTICE_DAYS,
  COOP_CAPITAL_CALL_PCT,
  COOP_DELIVERY_BUYER_ID,
  COOP_FAILURE_STANDING_PENALTY,
  COOP_NEIGHBOUR_ID,
  COOP_PATRONAGE_CENTS_PER_BU,
  capitalCallCents,
  coopCallDeferrals,
  coopFailureExposure,
  patronageCents,
} from './coop.ts';
import { applyCropWorkOrderCompletion } from './crop-completion.ts';
import { applyFieldOperationCompletion } from './crop-operations.ts';
import { postUncoveredObligation } from './finance/obligations-night.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { adjustReputation, COUNTERPARTY } from './reputation.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import { isTrafficable, soilTrafficabilityReason } from './soil.ts';
import type { FarmState, ScheduledItemState } from './state/types.ts';
import {
  contractorTileWaterloggingRelief,
  DEFAULT_TILE_SYSTEM,
  installTile,
  type TileSystem,
  tileInstallationCostCents,
} from './tile-drainage.ts';
import {
  tillageConflictReason,
  tillageSystemForbids,
} from './tillage-policy.ts';

/**
 * Calculates a member's patronage from eligible delivered bushels at the one
 * published rate. Purpose: Night and delivery settlement must price the same
 * bushel identically. Owner: co-op domain. Sync: the rate authority is
 * `COOP_PATRONAGE_CENTS_PER_BU`; callers cannot supply a private rate.
 */
export function coopPatronageCents(
  eligibleBushels: number,
  rateCentsPerUnit: number = COOP_PATRONAGE_CENTS_PER_BU,
): number {
  return patronageCents(eligibleBushels, rateCentsPerUnit);
}

// @lat: [[finance#Finance and capital#Night settlement]]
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

/** Prefix marking an engine-issued call already scheduled for a crop year. */
export const COOP_CALL_SCHEDULED_PREFIX = 'coop_call_scheduled:';

/** Prefix marking an engine-issued failure already queued for a crop year. */
export const COOP_FAILURE_SCHEDULED_PREFIX = 'coop_failure_engine:';

/** Prefix marking a defaulted co-op call. */
export const COOP_CALL_DEFAULT_PREFIX = 'coop_call_default:';

/** State-derived terms of a co-op capital call. Callers cannot set any field. */
export interface CoopCapitalCallTerms {
  readonly callPct: number;
  readonly amountCents: number;
  readonly dueDay: number;
  readonly dueYearIndex: number;
}

/**
 * Derives the annual call from membership equity and the published notice
 * period. Purpose: the co-op, not the member, decides size and due date; every
 * tool reports caller-supplied equivalents as ignored. Owner: co-op domain.
 * Sync: uses the 365-day crop year and the single `COOP_CAPITAL_CALL_PCT`.
 */
export function coopCapitalCallTerms(
  state: FarmState,
  clock: SimClock = state.clock,
): CoopCapitalCallTerms {
  const equityCents = Math.max(
    0,
    Math.round(state.extendedSystems?.coop?.equityCents ?? 0),
  );
  const rawDay = clock.day + COOP_CAPITAL_CALL_NOTICE_DAYS;
  return {
    callPct: COOP_CAPITAL_CALL_PCT,
    amountCents: capitalCallCents(equityCents, COOP_CAPITAL_CALL_PCT),
    dueDay: rawDay <= 365 ? rawDay : rawDay - 365,
    dueYearIndex: clock.yearIndex + (rawDay > 365 ? 1 : 0),
  };
}

/**
 * Engine producer for the annual capital call. Purpose: the world initiates
 * the obligation once per crop year, so the call is not member-authored. Owner:
 * co-op Night seam. Sync: the guard key and scheduled id are year-derived, so
 * a repeated Night pass cannot schedule twice.
 */
export function scheduleEngineCoopCapitalCall(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const coop = state.extendedSystems?.coop;
  if (coop === undefined || coop.equityCents <= 0) return state;
  if (clock.day < COOP_CAPITAL_CALL_ISSUE_DAY) return state;
  const applications = state.programsState?.applications ?? [];
  const key = `${COOP_CALL_SCHEDULED_PREFIX}${clock.yearIndex}`;
  if (applications.includes(key)) return state;
  const terms = coopCapitalCallTerms(state, clock);
  if (terms.amountCents <= 0) return state;
  const id = `COOPCALL-ENGINE-${clock.yearIndex}`;
  const scheduled = state.scheduled.some((item) => item.id === id)
    ? state.scheduled
    : [
        ...state.scheduled,
        {
          id,
          kind: COOP_CAPITAL_CALL_KIND,
          dueDay: terms.dueDay,
          dueYearIndex: terms.dueYearIndex,
          amountCents: terms.amountCents,
        },
      ];
  return withApplications({ ...state, scheduled }, [...applications, key]);
}

/**
 * Engine producer for year-end co-op failure. Purpose: a call that actually
 * defaulted during the year can escalate into a co-op failure without a member
 * tool. Owner: co-op Night seam. Sync: one failure key per year and the same
 * applications list the write-down reads.
 */
export function scheduleEngineCoopFailure(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const coop = state.extendedSystems?.coop;
  if (coop === undefined || coop.equityCents <= 0 || clock.day !== 365) {
    return state;
  }
  const applications = state.programsState?.applications ?? [];
  const key = `${COOP_FAILURE_SCHEDULED_PREFIX}${clock.yearIndex}`;
  if (applications.includes(key)) return state;
  const defaulted = applications.some((entry) =>
    entry.startsWith(`${COOP_CALL_DEFAULT_PREFIX}${clock.yearIndex}:`),
  );
  if (!defaulted) return state;
  return withApplications(state, [
    ...applications,
    key,
    `${COOP_FAILURE_PREFIX}${clock.yearIndex}`,
  ]);
}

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

/** Funds key holding the recoverable balance of every outstanding defaulted co-op call. */
export function coopCallDebtKey(_yearIndex?: number): string {
  return 'coop_call_default_cents';
}

/** Prefix marking the unpaid remainder of a defaulted co-op call as a payable. */
export const COOP_CALL_PAYABLE_PREFIX = 'coop_call_payable:';

/** Prefix holding the payable balance of one defaulted co-op call. */
export const COOP_CALL_PAYABLE_CENTS_PREFIX = 'coop_call_payable_cents:';

/**
 * Applies one published default consequence after the deferral cap: bounded
 * equity write-down, standing/reputation hit, and a recoverable debt marker.
 * Purpose: an unpaid call can no longer simply stop matching. Owner: co-op
 * Night seam. Sync: the default key is id-derived so it posts exactly once.
 */
export function applyCoopCallDefault(
  state: FarmState,
  item: ScheduledItemState,
  clock: SimClock,
): FarmState {
  const coop = state.extendedSystems?.coop;
  if (coop === undefined) return state;
  const applications = state.programsState?.applications ?? [];
  const defaultKey = `${COOP_CALL_DEFAULT_PREFIX}${clock.yearIndex}:${item.id}`;
  if (applications.includes(defaultKey)) {
    return {
      ...state,
      scheduled: state.scheduled.filter((entry) => entry.id !== item.id),
    };
  }
  const equityPenalty = capitalCallCents(
    coop.equityCents,
    COOP_CALL_DEFAULT_EQUITY_PCT,
  );
  const writeDownCents = Math.min(
    Math.max(0, accountBalanceCents(state.ledger, 'coop_equity')),
    equityPenalty,
  );
  const callCents = Math.max(0, Math.round(item.amountCents ?? 0));
  const payableCents = Math.max(0, callCents - writeDownCents);
  let ledger =
    writeDownCents > 0
      ? postLedgerEntry(state.ledger, clock, `Co-op call default ${item.id}`, [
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
        ])
      : state.ledger;
  if (payableCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      clock,
      `Co-op call default payable ${item.id}`,
      [
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: payableCents,
        },
        {
          accountId: 'accounts_payable',
          direction: 'credit',
          amountCents: payableCents,
        },
      ],
    );
  }
  const debtKey = coopCallDebtKey(clock.yearIndex);
  const payableFundsKey = `${COOP_CALL_PAYABLE_CENTS_PREFIX}${item.id}`;
  const funds = {
    ...(state.programsState?.funds ?? {}),
    [debtKey]: (state.programsState?.funds?.[debtKey] ?? 0) + writeDownCents,
    ...(payableCents > 0 ? { [payableFundsKey]: payableCents } : {}),
  };
  const settled: FarmState = {
    ...state,
    ledger,
    scheduled: state.scheduled.filter((entry) => entry.id !== item.id),
    extendedSystems: {
      ...state.extendedSystems,
      coop: {
        ...coop,
        equityCents: Math.max(0, coop.equityCents - writeDownCents),
      },
    },
    programsState: {
      applications: [
        ...applications,
        defaultKey,
        ...(payableCents > 0 ? [`${COOP_CALL_PAYABLE_PREFIX}${item.id}`] : []),
      ],
      funds,
    },
    notices: [
      ...state.notices,
      {
        id: `NOTICE-COOP-CALL-DEFAULT-${clock.yearIndex}-${item.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'COOP_CALL_DEFAULT',
        message: `Co-op capital call ${item.id} defaulted: ${writeDownCents}c equity forfeited, ${COOP_CALL_DEFAULT_STANDING_PENALTY} standing points lost; enablingTool pay_coop_call`,
      },
    ],
  };
  return adjustReputation(
    adjustNeighbourStanding(
      settled,
      COOP_NEIGHBOUR_ID,
      -COOP_CALL_DEFAULT_STANDING_PENALTY,
      clock,
    ),
    COUNTERPARTY.coopContract,
    -COOP_CALL_DEFAULT_STANDING_PENALTY,
    `co-op call default ${item.id}`,
    clock,
  );
}

/** Folds year-keyed default debt from older saves into the shared balance. */
function consolidateLegacyCoopCallDebt(state: FarmState): FarmState {
  const funds = state.programsState?.funds ?? {};
  const debtKey = coopCallDebtKey();
  let balance = Math.max(0, Math.round(funds[debtKey] ?? 0));
  const nextFunds = { ...funds };
  let changed = false;
  for (const [key, value] of Object.entries(funds)) {
    if (key === debtKey || !key.startsWith(`${debtKey}:`)) continue;
    balance += Math.max(0, Math.round(value ?? 0));
    delete nextFunds[key];
    changed = true;
  }
  if (!changed) return state;
  nextFunds[debtKey] = balance;
  return {
    ...state,
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: nextFunds,
    },
  };
}

/** Total restorable default debt, including year-keyed balances from older saves. */
export function outstandingCoopCallDebtCents(state: FarmState): number {
  const funds = state.programsState?.funds ?? {};
  const debtKey = coopCallDebtKey();
  return Object.entries(funds)
    .filter(([key]) => key === debtKey || key.startsWith(`${debtKey}:`))
    .reduce(
      (total, [, value]) => total + Math.max(0, Math.round(value ?? 0)),
      0,
    );
}

/**
 * Clears the payable leg of defaulted calls once their restorable balance has
 * been paid, so a settled default leaves no residual liability.
 */
export function settleDefaultedCoopCallPayables(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const applications = state.programsState?.applications ?? [];
  const payableMarkers = applications.filter((entry) =>
    entry.startsWith(COOP_CALL_PAYABLE_PREFIX),
  );
  if (payableMarkers.length === 0) return state;
  if (outstandingCoopCallDebtCents(state) > 0) return state;
  const funds = { ...(state.programsState?.funds ?? {}) };
  let payableCents = 0;
  for (const marker of payableMarkers) {
    const id = marker.slice(COOP_CALL_PAYABLE_PREFIX.length);
    const key = `${COOP_CALL_PAYABLE_CENTS_PREFIX}${id}`;
    payableCents += Math.max(0, Math.round(funds[key] ?? 0));
    delete funds[key];
  }
  const ledger =
    payableCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          'Defaulted co-op call payable settled',
          [
            {
              accountId: 'accounts_payable',
              direction: 'debit',
              amountCents: payableCents,
            },
            {
              accountId: 'losses',
              direction: 'credit',
              amountCents: payableCents,
            },
          ],
        )
      : state.ledger;
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    programsState: {
      applications: applications.filter(
        (entry) => !entry.startsWith(COOP_CALL_PAYABLE_PREFIX),
      ),
      funds,
    },
  };
}

/**
 * Defaults outstanding co-op calls that are past the published deferral cap.
 * Purpose: a capped unpaid call can no longer be pushed forward indefinitely.
 * Owner: co-op Night seam. Sync: each item keeps its id-derived default marker
 * and recoverable debt key, so a repeated pass cannot settle it twice.
 */
export function settleOverdueCoopCalls(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const reconciled = settleDefaultedCoopCallPayables(
    consolidateLegacyCoopCallDebt(state),
    clock,
  );
  const todayOrdinal = clock.yearIndex * 365 + clock.day;
  const overdue = reconciled.scheduled.filter(
    (item) =>
      item.kind === COOP_CAPITAL_CALL_KIND &&
      (item.amountCents ?? 0) > 0 &&
      coopCallDeferrals(reconciled, item.id) > COOP_CALL_DEFERRAL_CAP &&
      // The cap is a count of chances, not an early default: the call must
      // actually reach its shifted due date first (CH-11).
      (item.dueYearIndex ?? clock.yearIndex) * 365 + (item.dueDay ?? 0) <=
        todayOrdinal,
  );
  if (overdue.length === 0) return reconciled;
  let next = reconciled;
  for (const item of overdue) {
    next = applyCoopCallDefault(next, item, clock);
  }
  return next;
}

/** Read-only unpaid-call exposure published before any default is applied. */
export interface CoopDefaultExposure {
  readonly callIds: readonly string[];
  readonly unpaidCents: number;
  readonly defaultEligibleCents: number;
  readonly deferrals: number;
  readonly debtCents: number;
}

/** Reports outstanding co-op calls and the recoverable default debt. */
export function coopDefaultExposure(state: FarmState): CoopDefaultExposure {
  const applications = state.programsState?.applications ?? [];
  const outstanding = state.scheduled.filter(
    (item) =>
      item.kind === COOP_CAPITAL_CALL_KIND && (item.amountCents ?? 0) > 0,
  );
  const defaultedIds = applications
    .filter((entry) => entry.startsWith(COOP_CALL_DEFAULT_PREFIX))
    .map((entry) => {
      const rest = entry.slice(COOP_CALL_DEFAULT_PREFIX.length);
      const separator = rest.indexOf(':');
      return separator < 0 ? rest : rest.slice(separator + 1);
    });
  const restorableCents = outstandingCoopCallDebtCents(state);
  const payableCents = applications
    .filter((entry) => entry.startsWith(COOP_CALL_PAYABLE_PREFIX))
    .reduce((total, entry) => {
      const id = entry.slice(COOP_CALL_PAYABLE_PREFIX.length);
      return (
        total +
        Math.max(
          0,
          Math.round(
            state.programsState?.funds?.[
              `${COOP_CALL_PAYABLE_CENTS_PREFIX}${id}`
            ] ?? 0,
          ),
        )
      );
    }, 0);
  return {
    callIds: [
      ...new Set([...outstanding.map((item) => item.id), ...defaultedIds]),
    ],
    unpaidCents: outstanding.reduce(
      (total, item) => total + (item.amountCents ?? 0),
      0,
    ),
    defaultEligibleCents: outstanding
      .filter(
        (item) => coopCallDeferrals(state, item.id) > COOP_CALL_DEFERRAL_CAP,
      )
      .reduce((total, item) => total + (item.amountCents ?? 0), 0),
    deferrals: outstanding.reduce(
      (max, item) => Math.max(max, coopCallDeferrals(state, item.id)),
      0,
    ),
    debtCents: restorableCents + payableCents,
  };
}

/**
 * True when the co-op membership is live: shares are held and no failure is
 * still uncleared for the current crop year. Mutating co-op tools and the
 * capital-call settlement should gate on this instead of `coop !== undefined`,
 * so a failed or departed membership cannot keep delivering or paying calls.
 */
export function coopMembershipActive(state: FarmState): boolean {
  const coop = state.extendedSystems?.coop;
  if (coop === undefined) return false;
  // Absent shares is a legacy member record; an explicit zero means the
  // membership was departed or written down.
  if (coop.membershipShares !== undefined && coop.membershipShares <= 0) {
    return false;
  }
  if (
    coop.failedYearIndex !== undefined &&
    coop.failedYearIndex >= state.clock.yearIndex
  ) {
    return false;
  }
  return true;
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
  // A failed or departed member holds no live membership: scheduled calls are
  // cancelled by the failure write-down, and any legacy leftover must not settle.
  if (coop === undefined || !coopMembershipActive(state)) return state;
  let next = state;
  for (const item of due) {
    const callCents = item.amountCents ?? 0;
    const deferralKey = `${COOP_CALL_DEFERRALS_KEY_PREFIX}${item.id}`;
    const deferrals = coopCallDeferrals(next, item.id);
    if (next.finance.cashCents < callCents) {
      const shiftedAbsolute = clock.yearIndex * 365 + (clock.day - 1) + 7;
      const shiftedDay = (shiftedAbsolute % 365) + 1;
      const shiftedYearIndex = Math.floor(shiftedAbsolute / 365);
      const capReached = deferrals >= COOP_CALL_DEFERRAL_CAP;
      const capNoticeId = `NOTICE-COOP-CALL-DEFERRAL-CAP-${clock.yearIndex}-${item.id}`;
      let deferralNotice: FarmState['notices'][number] | undefined;
      if (capReached) {
        if (!next.notices.some((existing) => existing.id === capNoticeId)) {
          deferralNotice = {
            id: capNoticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'DEFERRAL_CAP_REACHED',
            message: `Co-op capital call ${item.id} reached the ${COOP_CALL_DEFERRAL_CAP}-deferral cap after ${deferrals} deferral(s): still owed ${callCents}c, next due ${shiftedYearIndex}:${shiftedDay}; enablingTool coop_capital_call`,
          };
        }
      } else {
        deferralNotice = {
          id: `NOTICE-COOP-CALL-DEFERRED-${item.id}-${deferrals}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COOP_CAPITAL_CALL_DEFERRED',
          message: `Co-op capital call ${item.id} deferred ${deferrals + 1}/${COOP_CALL_DEFERRAL_CAP} to ${shiftedYearIndex}:${shiftedDay}: insufficient cash; enablingTool coop_capital_call`,
        };
      }
      next = {
        ...next,
        scheduled: next.scheduled.map((scheduledItem) =>
          scheduledItem.id === item.id
            ? {
                ...scheduledItem,
                dueDay: shiftedDay,
                dueYearIndex: shiftedYearIndex,
              }
            : scheduledItem,
        ),
        programsState: {
          applications: next.programsState?.applications ?? [],
          funds: {
            ...(next.programsState?.funds ?? {}),
            [deferralKey]: deferrals + 1,
          },
        },
        notices:
          deferralNotice === undefined
            ? next.notices
            : [...next.notices, deferralNotice],
      };
      continue;
    }
    // Re-read the co-op record each iteration: an earlier call in this same
    // pass has already posted equity to the ledger, so writing from the
    // pre-loop snapshot would drop its increment and desync the invariant.
    const currentCoop = next.extendedSystems?.coop ?? coop;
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
          ...currentCoop,
          equityCents: currentCoop.equityCents + callCents,
          capitalCallCents: (currentCoop.capitalCallCents ?? 0) + callCents,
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
    // Unpaid co-op checks are the open money the co-op still owes the farm:
    // deferred/forward receivables and queued collections under its buyer
    // key, plus any legacy recorded funds figure. Deriving it from state
    // keeps the notice's exposure leg live instead of reading a key no path
    // writes.
    unpaidCheckCents: Math.max(
      state.programsState?.funds?.[`coop_unpaid_check_${clock.yearIndex}`] ??
        0,
      (state.market?.contracts ?? [])
        .filter(
          (contract) =>
            contract.buyer === COOP_DELIVERY_BUYER_ID ||
            contract.buyer === COOP_NEIGHBOUR_ID,
        )
        .reduce(
          (total, contract) =>
            total + Math.max(0, contract.receivableCents ?? 0),
          0,
        ) +
        state.scheduled
          .filter(
            (item) =>
              item.kind === 'collection' &&
              item.productId === COOP_DELIVERY_BUYER_ID,
          )
          .reduce(
            (total, item) => total + Math.max(0, item.amountCents ?? 0),
            0,
          ),
    ),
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
        message: `Co-op failure: ${writeDownCents}c written down (exposure ${exposure.totalExposureCents}c, unpaid checks ${exposure.unpaidCheckExposedCents}c); advisory member loss ${coopFailureLossCents(writeDownCents)}c; enablingTool join_coop`,
      },
    ],
  };
  const written: FarmState = {
    ...withApplications(next, [...applications, writtenKey]),
    // A failed membership cannot carry open capital calls into a future year.
    scheduled: next.scheduled.filter(
      (item) => item.kind !== COOP_CAPITAL_CALL_KIND,
    ),
    extendedSystems: {
      ...next.extendedSystems,
      coop: {
        ...coop,
        equityCents: 0,
        membershipShares: 0,
        failedYearIndex: clock.yearIndex,
      },
    },
  };
  return adjustReputation(
    adjustNeighbourStanding(
      written,
      COOP_NEIGHBOUR_ID,
      -COOP_FAILURE_STANDING_PENALTY,
      clock,
    ),
    COUNTERPARTY.coopContract,
    -COOP_FAILURE_STANDING_PENALTY,
    `co-op failure ${clock.yearIndex}`,
    clock,
  );
}

/** Scheduled-item kind used by booked custom-hire contractor work. */
export const CONTRACTOR_BOOKING_KIND = 'contractor_booking';

/** Single published cancellation rate for locked contractor bookings. */
export { CONTRACTOR_CANCELLATION_PCT as CONTRACTOR_BOOKING_CANCELLATION_PCT } from './contractor-terms.ts';

/** Small nonzero relevance floor for co-op, contract and diversified levers. */
export const BASELINE_OPPORTUNITY_RELEVANCE = 5;

/** Returns the forfeited penalty for cancelling a locked booking. */
export function contractorBookingCancellationCents(
  lockedCostCents: number,
): number {
  return contractorForfeitureCents(lockedCostCents);
}

/**
 * Applies the 25% forfeiture and contractor standing hit exactly once when a
 * locked booking is cancelled or lapses: cash when available, otherwise accrued as
 * an unpaid liability so lapsing is never cheaper than paying.
 */
export function settleBookingForfeiture(
  state: FarmState,
  item: ScheduledItemState,
  clock: SimClock,
  reason: string,
): { readonly state: FarmState; readonly penaltyCents: number } {
  const penaltyCents = contractorBookingCancellationCents(
    item.amountCents ?? 0,
  );
  const serviceEnablingTool = contractorServiceEnablingTool(
    item.productId ?? '',
  );
  const affordable = state.finance.cashCents >= penaltyCents;
  let settled = state;
  if (affordable) {
    const ledger = postLedgerEntry(
      state.ledger,
      clock,
      `Contractor booking forfeiture ${item.id}`,
      [
        {
          accountId: 'contractor_expense',
          direction: 'debit',
          amountCents: penaltyCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: penaltyCents },
      ],
    );
    settled = {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  } else {
    settled = postUncoveredObligation(
      state,
      clock,
      `contractor_booking_forfeiture:${item.id}`,
      penaltyCents,
      'contractor_expense',
    );
  }
  return {
    penaltyCents,
    state: adjustReputation(
      {
        ...settled,
        scheduled: settled.scheduled.filter(
          (scheduled) => scheduled.id !== item.id,
        ),
        notices: [
          ...settled.notices,
          {
            id: `NOTICE-CONTRACTOR-FORFEIT-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'CONTRACTOR_BOOKING_FORFEITED',
            ...(serviceEnablingTool === undefined
              ? {}
              : { enablingTool: serviceEnablingTool }),
            message: affordable
              ? `${reason}: ${penaltyCents}c forfeited (25%) and contractor standing ${CONTRACTOR_BOOKING_CANCEL_STANDING}`
              : `${reason}: ${penaltyCents}c forfeited (25%) recorded as unpaid accounts payable and contractor standing ${CONTRACTOR_BOOKING_CANCEL_STANDING}`,
          },
        ],
      },
      COUNTERPARTY.contractor,
      CONTRACTOR_BOOKING_CANCEL_STANDING,
      reason,
      clock,
    ),
  };
}

/** Bounded relevance used before a co-op/contract/diversified domain is active. */
export function coopOpportunityRelevance(active: boolean): number {
  return active ? 25 : BASELINE_OPPORTUNITY_RELEVANCE;
}

/** Zeroed-or-live diversified observation block emitted unconditionally. */
export function diversifiedObservationBlock(state: FarmState): {
  readonly active: boolean;
  readonly energySites: number;
  readonly digesters: number;
  readonly relevance: number;
} {
  const diversified = state.extendedSystems?.diversified;
  const energySites = diversified?.energySites.length ?? 0;
  const digesters = diversified?.digesters.length ?? 0;
  const active = energySites + digesters > 0;
  return {
    active,
    energySites,
    digesters,
    relevance: coopOpportunityRelevance(active),
  };
}

/** Inputs the Night settlement path needs to turn a booking into field work. */
export interface ContractorBookingEffectInput {
  readonly sprayProductId?: string;
  readonly sprayRateLPerAcre?: number;
  readonly plantCropId?: string;
  readonly seedUnits?: number;
  readonly seedUnit?: string;
  readonly crops?: CropCatalog;
  /** Grain-handling catalog for harvest settlement (drying, grade, shrink). */
  readonly grainHandling?: GrainHandlingCatalog;
}

// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
/** Builds the completed work order described by a settled contractor booking. */
export function contractorBookingWorkOrder(
  item: ScheduledItemState,
  fieldId: string,
  acres: number,
  clock: SimClock,
  effectData?: WorkOrderState['effectData'],
): WorkOrderState {
  const service = item.productId ?? '';
  const operation =
    service === 'spraying'
      ? 'spray'
      : service === 'plant' || service === 'drill'
        ? 'plant'
        : service === 'till' || service === 'tiling'
          ? 'till'
          : service === 'combine_harvest'
            ? 'harvest'
            : 'haul';
  return {
    id: `WO-CONTRACTOR-${item.id}`,
    operation,
    fieldId,
    acres,
    machineId: 'CONTRACTOR',
    operatorId: 'CONTRACTOR',
    priority: 0,
    createdTick: clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: clock.ticks,
    lastProgressTick: clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    ...(effectData === undefined ? {} : { effectData }),
  };
}

/**
 * Installs the tile system a `tiling` hire pays for on the named field.
 * Returns null for an already-tiled or frozen field so callers can reject or
 * fall back without double-posting the drainage asset.
 */
export function contractorTileInstallEffect(
  state: FarmState,
  fieldId: string,
  acres: number,
): {
  readonly state: FarmState;
  readonly costCents: number;
  readonly system: TileSystem;
  readonly relief: number;
} | null {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return null;
  if (field.drainage?.tileInstalled === true) return null;
  if (field.soil.temperatureC <= 0) return null;
  const system = DEFAULT_TILE_SYSTEM;
  const costCents = tileInstallationCostCents(acres, system);
  const drainage = installTile(
    field.drainage ?? {
      acres: field.acres,
      tileInstalled: false,
      tile: null,
      wetSpotFraction: 0,
      waterwayFraction: 0,
    },
    system,
  );
  return {
    state: {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === fieldId ? { ...candidate, drainage } : candidate,
      ),
    },
    costCents,
    system,
    relief: contractorTileWaterloggingRelief(drainage),
  };
}

/**
 * Returns the completed, booking-bound `spray_field` order that fulfils a spraying
 * booking; both id and field must match, never an unrelated order.
 */
function boundSprayApplication(
  state: FarmState,
  item: ScheduledItemState,
): WorkOrderState | undefined {
  return state.workOrders.find(
    (order) =>
      order.status === 'complete' &&
      order.fieldId === (item.supplierId ?? '') &&
      order.effectData?.kind === 'spray_field' &&
      order.effectData.bookingId === item.id,
  );
}

/**
 * Returns the completed planting order that fulfils a drill/plant booking: both the
 * booked field and persisted booking id must match, so Night never synthesizes a
 * stand from unrelated inputs.
 */
function boundPlantApplication(
  state: FarmState,
  item: ScheduledItemState,
): WorkOrderState | undefined {
  return state.workOrders.find(
    (order) =>
      order.status === 'complete' &&
      order.fieldId === (item.supplierId ?? '') &&
      order.effectData?.kind === 'plant_crop' &&
      order.effectData.bookingId === item.id,
  );
}

/**
 * Applies a booked contractor's real field effect when effect inputs exist.
 * Purpose: a `recorded_only` booking settles cost and standing without moving
 * grain. Owner: Night contractor settlement. Sync: the marker is persisted on
 * the scheduled item at hire time; legacy items without it fall back to the
 * recorded-only service ids so older saves settle identically.
 */
function contractorBookingFieldEffect(
  state: FarmState,
  item: ScheduledItemState,
  clock: SimClock,
  seed = 'farmbench',
  input: ContractorBookingEffectInput = {},
): FarmState {
  const field = state.fields.find(
    (candidate) => candidate.id === (item.supplierId ?? ''),
  );
  if (field === undefined) return state;
  const service = item.productId ?? '';
  if (
    item.effectKind === 'recorded_only' ||
    (item.effectKind === undefined &&
      (service === 'hauling' || service === 'trucking'))
  ) {
    return state;
  }
  if (service === 'combine_harvest') {
    if (input.crops === undefined || field.cropStand?.stage !== 'mature') {
      return state;
    }
    const order = contractorBookingWorkOrder(
      item,
      field.id,
      field.acres,
      clock,
      { kind: 'harvest_crop', cropId: field.cropStand.cropId },
    );
    return applyCropWorkOrderCompletion(
      state,
      order,
      input.crops,
      clock,
      input.grainHandling,
      seed,
    );
  }
  if (service === 'spraying') {
    // The bound `spray_field` work order already applied the gated application
    // when it completed. Night settles the fee only; re-applying here would
    // double-dose the field and would bypass the label gates a second time.
    return state;
  }
  if (service === 'plant' || service === 'drill') {
    // The bound `plant_field` order already created the stand through the seed
    // and soil/frost gates. Synthesizing another plant completion here would
    // mint a stand without seed drawdown and can throw on inconsistent inputs,
    // aborting the Night tick. Settlement checks the binding before charging.
    return state;
  }
  if (service === 'tiling') {
    return (
      contractorTileInstallEffect(state, field.id, field.acres)?.state ?? state
    );
  }
  if (service === 'till') {
    if (tillageSystemForbids(field, 'till') || !isTrafficable(field.soil)) {
      return state;
    }
    const order = contractorBookingWorkOrder(
      item,
      field.id,
      item.acres ?? field.acres,
      clock,
    );
    return applyFieldOperationCompletion(state, order, clock, seed);
  }
  return state;
}

/**
 * Pushes a harvest booking to the next Night when the target stand cannot yet
 * be cut. Owner: Night contractor settlement. Sync: no cash or reputation
 * moves here; the notice names `hire_contractor`/`advance_one_day` so the agent
 * can wait for maturity instead of paying for an empty field.
 */
function deferUnharvestedContractorBooking(
  state: FarmState,
  item: ScheduledItemState,
  clock: SimClock,
  stage: string,
): FarmState {
  return {
    ...state,
    scheduled: state.scheduled.map((scheduled) =>
      scheduled.id === item.id
        ? { ...scheduled, dueDay: Math.min(365, clock.day + 1) }
        : scheduled,
    ),
    notices: [
      ...state.notices,
      {
        id: `NOTICE-CONTRACTOR-CROP-NOT-MATURE-${item.id}-${clock.day}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'CONTRACTOR_CROP_NOT_MATURE',
        message: `Contractor booking ${item.id} deferred: field ${item.supplierId ?? ''} is ${stage}, not mature. Use hire_contractor or advance_one_day; no charge posted.`,
      },
    ],
  };
}

/**
 * Defers a drill/plant booking whose enabling `plant_field` work has not
 * completed. Purpose: a paid booking stays recoverable instead of being charged
 * for work that never happened. Owner: Night contractor settlement. Sync: the
 * notice names `plant_field` and the booking id; three defers exhaust the
 * shared deferral budget and the normal forfeiture path retires the item.
 */
function deferAwaitingEnablement(
  state: FarmState,
  item: ScheduledItemState,
  clock: SimClock,
  deferrals: number,
): FarmState {
  if (deferrals >= 3) {
    return settleBookingForfeiture(
      state,
      item,
      clock,
      `Contractor booking ${item.id} had no matching plant_field application`,
    ).state;
  }
  return {
    ...state,
    scheduled: state.scheduled.map((scheduled) =>
      scheduled.id === item.id
        ? { ...scheduled, dueDay: Math.min(365, clock.day + 1) }
        : scheduled,
    ),
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: {
        ...(state.programsState?.funds ?? {}),
        [`contractor_booking_deferrals:${item.id}`]: deferrals + 1,
      },
    },
    notices: [
      ...state.notices,
      {
        id: `NOTICE-CONTRACTOR-AWAITING-ENABLEMENT-${item.id}-${deferrals}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'CONTRACTOR_BOOKING_AWAITING_ENABLEMENT',
        message: `Contractor booking ${item.id} awaits plant_field on ${item.supplierId ?? ''}; no charge posted.`,
      },
    ],
  };
}

// @lat: [[finance-night#Night finance internals#Night and work-order wiring]]
/** Charges due contractor bookings at Night and releases their capacity item. */
export function settleDueContractorBookings(
  state: FarmState,
  clock: SimClock,
  seed = 'farmbench',
  effectInput: ContractorBookingEffectInput = {},
): FarmState {
  const now = clock.yearIndex * 365 + clock.day;
  const due = state.scheduled.filter(
    (item) =>
      item.kind === CONTRACTOR_BOOKING_KIND &&
      (item.dueYearIndex ?? clock.yearIndex) * 365 + item.dueDay <= now &&
      Number.isSafeInteger(item.amountCents) &&
      (item.amountCents ?? 0) > 0,
  );
  let next = state;
  for (const item of due) {
    const noticeId = `NOTICE-CONTRACTOR-BOOKING-${item.id}`;
    if (next.notices.some((notice) => notice.id === noticeId)) continue;
    const costCents = item.amountCents ?? 0;
    const dueStamp = (item.dueYearIndex ?? clock.yearIndex) * 365 + item.dueDay;
    const deferralKey = `contractor_booking_deferrals:${item.id}`;
    const deferrals = next.programsState?.funds?.[deferralKey] ?? 0;
    // Stale bookings and bookings that exhaust the deferral cap expire once
    // with a specific notice; they never linger as a silent liability.
    if (
      now - dueStamp > 7 ||
      (next.finance.cashCents < costCents && deferrals >= 3)
    ) {
      const forfeiture = settleBookingForfeiture(
        next,
        item,
        clock,
        `Contractor booking ${item.id} expired unsettled after ${deferrals} deferral(s)`,
      );
      next = {
        ...forfeiture.state,
        notices: [
          ...forfeiture.state.notices,
          {
            id: `NOTICE-CONTRACTOR-BOOKING-EXPIRED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'CONTRACTOR_BOOKING_EXPIRED',
            message: `Contractor booking ${item.id} expired unsettled after ${deferrals} deferral(s): ${forfeiture.penaltyCents}c forfeited (25%) and contractor standing ${CONTRACTOR_BOOKING_CANCEL_STANDING}`,
          },
        ],
      };
      continue;
    }
    const specEndDay = item.contractorSpec?.endDay;
    if (
      specEndDay !== undefined &&
      now >
        (item.dueYearIndex ?? clock.yearIndex) * 365 + Math.min(365, specEndDay)
    ) {
      const forfeiture = settleBookingForfeiture(
        next,
        item,
        clock,
        `Contractor booking ${item.id} missed its window ending day ${specEndDay}`,
      );
      next = {
        ...forfeiture.state,
        notices: [
          ...forfeiture.state.notices,
          {
            id: `NOTICE-CONTRACTOR-BOOKING-WINDOW-MISSED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'CONTRACTOR_BOOKING_WINDOW_MISSED',
            message: `Contractor booking ${item.id} missed its written window ending day ${specEndDay}: ${forfeiture.penaltyCents}c forfeited (25%) and contractor standing ${CONTRACTOR_BOOKING_CANCEL_STANDING}`,
          },
        ],
      };
      continue;
    }
    if (next.finance.cashCents < costCents) {
      if (deferrals < 3) {
        next = {
          ...next,
          scheduled: next.scheduled.map((scheduled) =>
            scheduled.id === item.id
              ? { ...scheduled, dueDay: Math.min(365, clock.day + 1) }
              : scheduled,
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
              id: `NOTICE-CONTRACTOR-BOOKING-DEFERRED-${item.id}-${deferrals}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'CONTRACTOR_BOOKING_DEFERRED',
              message: `Contractor booking ${item.id} deferred one day: insufficient cash`,
            },
          ],
        };
      }
      continue;
    }
    if (item.productId === 'till') {
      const target = next.fields.find(
        (candidate) => candidate.id === (item.supplierId ?? ''),
      );
      if (target !== undefined && tillageSystemForbids(target, 'till')) {
        next = {
          ...next,
          scheduled: next.scheduled.filter(
            (scheduled) => scheduled.id !== item.id,
          ),
          notices: [
            ...next.notices,
            {
              id: `NOTICE-CONTRACTOR-TILLAGE-CONFLICT-${item.id}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'CONTRACTOR_TILLAGE_CONFLICT',
              message: `Contractor booking ${item.id} skipped on ${target.id}: ${tillageConflictReason(target, 'till')}. Use set_tillage_system before booking; no charge posted.`,
            },
          ],
        };
        continue;
      }
      if (target !== undefined && !isTrafficable(target.soil)) {
        const reason = soilTrafficabilityReason(target.soil);
        if (deferrals >= 3) {
          next = settleBookingForfeiture(
            next,
            item,
            clock,
            `Contractor booking ${item.id} still untrafficable (${reason})`,
          ).state;
          continue;
        }
        next = {
          ...next,
          scheduled: next.scheduled.map((scheduled) =>
            scheduled.id === item.id
              ? { ...scheduled, dueDay: Math.min(365, clock.day + 1) }
              : scheduled,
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
              id: `NOTICE-CONTRACTOR-BOOKING-DEFERRED-${item.id}-${deferrals}-soil`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'CONTRACTOR_BOOKING_DEFERRED',
              message: `Contractor booking ${item.id} deferred one day: field ${target.id} is ${reason}; no charge posted. Use ${reason === 'saturated' ? 'manage_water_ops action:outlet' : 'end_day'}.`,
            },
          ],
        };
        continue;
      }
    }
    if (item.productId === 'tiling') {
      const target = next.fields.find(
        (candidate) => candidate.id === (item.supplierId ?? ''),
      );
      const effect =
        target === undefined
          ? null
          : contractorTileInstallEffect(
              next,
              target.id,
              item.acres ?? target.acres,
            );
      if (effect === null) {
        const reason =
          target === undefined
            ? 'target field missing'
            : target.drainage?.tileInstalled === true
              ? `field ${target.id} is already tiled`
              : `field ${target.id} soil is frozen`;
        if (deferrals >= 3) {
          next = settleBookingForfeiture(
            next,
            item,
            clock,
            `Contractor booking ${item.id} could not install tile: ${reason}`,
          ).state;
          continue;
        }
        next = {
          ...next,
          scheduled: next.scheduled.map((scheduled) =>
            scheduled.id === item.id
              ? { ...scheduled, dueDay: Math.min(365, clock.day + 1) }
              : scheduled,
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
              id: `NOTICE-CONTRACTOR-BOOKING-DEFERRED-${item.id}-${deferrals}-tiling`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'CONTRACTOR_BOOKING_DEFERRED',
              message: `Contractor booking ${item.id} deferred one day: ${reason}; no charge posted.`,
            },
          ],
        };
        continue;
      }
      // Install the tile system before the ledger step so the charge and the
      // +2 standing only post when a tile effect actually applied (TDI-H1).
      next = effect.state;
    }
    const isHarvestBooking = item.productId === 'combine_harvest';
    if (isHarvestBooking) {
      const target = next.fields.find(
        (candidate) => candidate.id === (item.supplierId ?? ''),
      );
      const stage = target?.cropStand?.stage;
      if (
        target === undefined ||
        stage !== 'mature' ||
        effectInput.crops === undefined
      ) {
        next = deferUnharvestedContractorBooking(
          next,
          item,
          clock,
          stage ?? 'without a crop stand',
        );
        continue;
      }
      const beforeEffect = next;
      try {
        next = contractorBookingFieldEffect(
          next,
          item,
          clock,
          seed,
          effectInput,
        );
      } catch {
        next = deferUnharvestedContractorBooking(
          next,
          item,
          clock,
          'not harvestable',
        );
        continue;
      }
      // Success is the settlement that actually happened, not the stand shape:
      // a perennial stand survives its harvest (regrow/reset), so checking
      // `cropStand` would defer a completed cut and never charge the locked
      // cost. The effect returns the same state object when it applied nothing.
      if (next === beforeEffect) {
        next = deferUnharvestedContractorBooking(
          next,
          item,
          clock,
          'not harvestable',
        );
        continue;
      }
    } else {
      if (
        item.productId === 'spraying' &&
        boundSprayApplication(next, item) === undefined
      ) {
        const forfeiture = settleBookingForfeiture(
          next,
          item,
          clock,
          `Contractor booking ${item.id} had no matching spray_field application`,
        );
        next = forfeiture.state;
        continue;
      }
      if (
        (item.productId === 'drill' || item.productId === 'plant') &&
        boundPlantApplication(next, item) === undefined
      ) {
        next = deferAwaitingEnablement(next, item, clock, deferrals);
        continue;
      }
      try {
        next = contractorBookingFieldEffect(
          next,
          item,
          clock,
          seed,
          effectInput,
        );
      } catch {
        next = deferAwaitingEnablement(next, item, clock, deferrals);
        continue;
      }
    }
    const recordedOnly =
      item.effectKind === 'recorded_only' ||
      (item.effectKind === undefined &&
        (item.productId === 'hauling' ||
          item.productId === 'trucking' ||
          item.productId === 'baling'));
    const isTiling = item.productId === 'tiling';
    const tiledField = isTiling
      ? next.fields.find(
          (candidate) => candidate.id === (item.supplierId ?? ''),
        )
      : undefined;
    const installed = tiledField?.drainage?.tileInstalled === true;
    const relief =
      installed && tiledField?.drainage !== undefined
        ? contractorTileWaterloggingRelief(tiledField.drainage)
        : 0;
    const recordedOnlyNextStep =
      item.productId === 'baling'
        ? 'bale through manage_forage'
        : 'deliver through schedule_delivery/scheduleHaul/haul_load/sell_spot';
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Contractor booking ${item.id}`,
      [
        {
          accountId: installed ? 'structures' : 'contractor_expense',
          direction: 'debit',
          amountCents: costCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: costCents },
      ],
    );
    next = adjustReputation(
      {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        scheduled: next.scheduled.filter(
          (scheduled) => scheduled.id !== item.id,
        ),
        notices: [
          ...next.notices,
          {
            id: noticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'CONTRACTOR_BOOKING_SETTLED',
            message: `Contractor booking ${item.id} settled for ${costCents}c${installed ? ` (tile waterlogging relief ${relief})` : ''}${recordedOnly ? `: recorded only — no grain moved; ${recordedOnlyNextStep}` : ''}`,
          },
        ],
      },
      COUNTERPARTY.contractor,
      CONTRACTOR_BOOKING_SETTLE_STANDING,
      'contractor booking honoured',
      clock,
    );
  }
  return next;
}
