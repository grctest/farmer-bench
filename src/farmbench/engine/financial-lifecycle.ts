/** Advances automatic expiry and settlement for market and land lifecycles. */
import type {
  EcosystemProgram,
  LandAuctionCatalog,
} from '../catalog/schemas.ts';
import type { SimClock } from './clock.ts';
import {
  ecosystemCreditsSettled,
  ecosystemRecordExpired,
  ecosystemSettlementCents,
  ecosystemSettlementMarker,
  ecosystemSettlementNoticeId,
  ecosystemSettlementOnceKey,
} from './ecosystem-markets.ts';
import {
  closeExpiredLandAuctions,
  expireRentRenegotiations,
} from './lease-engine.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from './ledger.ts';
import {
  createMarketState,
  FUTURES_MAINTENANCE_MARGIN_RATE,
  marketPrice,
} from './markets.ts';
import { expireNegotiationSessions } from './negotiation.ts';
import {
  optionExpired,
  optionInTheMoney,
  optionMaintenanceMarginPct,
  optionMarginCallCents,
  optionSettlementCashFlowCents,
  optionSettlementUnderlyingCents,
  settleOptionPosition,
} from './options.ts';
import { crpConservationConflict } from './programs.ts';
import { COUNTERPARTY, getReputationScore } from './reputation.ts';
import type { NoticeState } from './state/record-state.ts';
import type { FarmState } from './state/types.ts';
import {
  applyPendingAssetSaleGains,
  applyPendingLandSaleGains,
  postTaxDepreciationNight,
} from './tax.ts';

/** Structured financial lifecycle options exchanged between financial lifecycle callers. */
export interface FinancialLifecycleOptions {
  /** Ecosystem programmes used to settle verified credits at contract end. */
  readonly ecosystemPrograms?: readonly EcosystemProgram[];
  /** Catalog land auctions, used to close unbid-on lots and post the notice. */
  readonly landAuctions?: LandAuctionCatalog;
}

/** Structured financial lifecycle result exchanged between financial lifecycle callers. */
export interface FinancialLifecycleResult {
  readonly state: FarmState;
  readonly settledOptionIds: readonly string[];
  readonly marginCallIds: readonly string[];
  readonly expiredNegotiationIds: readonly string[];
  readonly expiredEcosystemIds: readonly string[];
  readonly settledEcosystemIds: readonly string[];
  readonly closedAuctionIds: readonly string[];
  readonly expiredRenegotiationIds: readonly string[];
}

// @lat: [[finance#Finance and capital#Lifecycles and reports]]
/**
 * Nightly lifecycle sweep: expiring options are exercised or expired at the
 * current mark, negotiation offers time out, ecosystem contracts settle or
 * expire, and stale land auctions/renegotiations close.
 */
export function advanceFinancialLifecycles(
  state: FarmState,
  clock: SimClock,
  options: FinancialLifecycleOptions = {},
): FinancialLifecycleResult {
  let next = state;
  let ledger = next.ledger;
  let cashChanged = false;
  const notices = [...next.notices];
  const noticeIds = new Set(notices.map((notice) => notice.id));
  const settledOptionIds: string[] = [];
  const marginCallIds: string[] = [];
  const expiredNegotiationIds: string[] = [];
  const expiredEcosystemIds: string[] = [];
  const settledEcosystemIds: string[] = [];
  const closedAuctionIds: string[] = [];
  const expiredRenegotiationIds: string[] = [];

  const positions = next.options?.positions ?? [];
  const nextPositions = positions.map((position) => {
    if (position.status !== 'open') return position;
    if (!optionExpired(position, clock.yearIndex, clock.day)) return position;
    const underlyingPriceCents = optionSettlementUnderlyingCents(
      next,
      position,
    );
    const settlement = settleOptionPosition({
      position,
      underlyingPriceCents,
      yearIndex: clock.yearIndex,
      day: clock.day,
      exercise: optionInTheMoney(position, underlyingPriceCents),
    });
    const flows = optionSettlementCashFlowCents(position, settlement);
    if (flows.settlementCashDeltaCents !== 0) {
      const amountCents = Math.abs(flows.settlementCashDeltaCents);
      ledger = postLedgerEntry(
        ledger,
        clock,
        `Auto-settle option ${position.id}`,
        flows.settlementCashDeltaCents > 0
          ? [
              { accountId: 'cash', direction: 'debit', amountCents },
              { accountId: 'marketing', direction: 'credit', amountCents },
            ]
          : [
              { accountId: 'marketing', direction: 'debit', amountCents },
              { accountId: 'cash', direction: 'credit', amountCents },
            ],
      );
      cashChanged = true;
    }
    if (flows.marginReleaseCents > 0) {
      ledger = postLedgerEntry(
        ledger,
        clock,
        `Option margin release ${position.id}`,
        [
          {
            accountId: 'cash',
            direction: 'debit',
            amountCents: flows.marginReleaseCents,
          },
          {
            accountId: 'margin',
            direction: 'credit',
            amountCents: flows.marginReleaseCents,
          },
        ],
      );
      cashChanged = true;
    }
    settledOptionIds.push(position.id);
    pushNotice(
      notices,
      noticeIds,
      `NOTICE-OPTION-SETTLED-${position.id}`,
      clock,
      'OPTION_AUTO_SETTLED',
      `Option ${position.id} ${settlement.reason} automatically at ${underlyingPriceCents} cents`,
    );
    return settlement.position;
  });
  if (settledOptionIds.length > 0) {
    next = {
      ...next,
      options: {
        ...next.options,
        positions: nextPositions,
        lastTradeYearIndex: clock.yearIndex,
        lastTradeDay: clock.day,
      },
    };
  }

  // The option-specific rate is authoritative. market-system's Night tick
  // posts the same shortfall first; optionMarginCallCents nets posted margin,
  // so aligning the rate prevents a second charge for the same shortfall.
  const maintenancePct = Math.max(
    optionMaintenanceMarginPct(),
    FUTURES_MAINTENANCE_MARGIN_RATE * 100,
  );
  const market = next.market ?? createMarketState();
  let marginPositions = next.options?.positions ?? [];
  for (const position of marginPositions) {
    if (position.side !== 'short' || position.status !== 'open') continue;
    const mark =
      marketPrice(market, position.underlyingCropId) ||
      position.strikeCentsPerUnit;
    const callCents = optionMarginCallCents({
      position,
      underlyingPriceCents: mark,
      maintenancePct,
      standingScore: getReputationScore(next, COUNTERPARTY.processor),
    });
    if (callCents <= 0) continue;
    ledger = postLedgerEntry(
      ledger,
      clock,
      `Option margin call ${position.id}`,
      [
        { accountId: 'margin', direction: 'debit', amountCents: callCents },
        { accountId: 'cash', direction: 'credit', amountCents: callCents },
      ],
    );
    cashChanged = true;
    marginPositions = marginPositions.map((candidate) =>
      candidate.id === position.id
        ? {
            ...candidate,
            marginCents: (candidate.marginCents ?? 0) + callCents,
          }
        : candidate,
    );
    marginCallIds.push(position.id);
    pushNotice(
      notices,
      noticeIds,
      `NOTICE-OPTION-MARGIN-${position.id}-${clock.day}`,
      clock,
      'OPTION_MARGIN_CALL',
      `Short option ${position.id} margin call of ${callCents} cents at mark ${mark}`,
    );
  }
  if (marginCallIds.length > 0) {
    next = {
      ...next,
      options: { ...next.options, positions: marginPositions },
    };
  }

  const sessions = next.negotiation?.sessions ?? [];
  const expiredSessions = expireNegotiationSessions(
    sessions,
    clock.yearIndex,
    clock.day,
  );
  const changedSessions = expiredSessions.filter(
    (session, index) => session.status !== sessions[index]?.status,
  );
  if (changedSessions.length > 0) {
    for (const session of changedSessions) {
      expiredNegotiationIds.push(session.id);
      pushNotice(
        notices,
        noticeIds,
        `NOTICE-NEGOTIATION-EXPIRED-${session.id}`,
        clock,
        'NEGOTIATION_EXPIRED',
        `Negotiation ${session.id} expired without agreement; reopen_negotiation restores the same session id`,
      );
    }
    next = {
      ...next,
      negotiation: {
        ...next.negotiation,
        sessions: expiredSessions,
        lastNegotiationYearIndex: clock.yearIndex,
        lastNegotiationDay: clock.day,
      },
    };
  }

  const ecosystemRecords = next.ecosystemMarkets?.records ?? [];
  const nextEcosystemRecords = ecosystemRecords.map((record) => {
    if (!ecosystemRecordExpired(record, clock.yearIndex, clock.day)) {
      return record;
    }
    if (record.status === 'verified') {
      if (ecosystemCreditsSettled(record)) {
        expiredEcosystemIds.push(record.id);
        return { ...record, status: 'expired' as const };
      }
      // Both Night passes and the explicit tool price from the
      // verification-time quote fixed on the record; a missing catalog option
      // must never expire a verified record without paying it.
      const paymentCents = ecosystemSettlementCents(record);
      const claimYear =
        record.lastVerificationYearIndex ?? record.startedYearIndex;
      const onceKey = ecosystemSettlementOnceKey(record);
      const conflict =
        crpConservationConflict(next, record.fieldId ?? '', claimYear) !==
        undefined;
      if (paymentCents > 0 && !conflict && !hasLedgerOnceKey(ledger, onceKey)) {
        ledger = postLedgerEntry(
          ledger,
          clock,
          `Auto-settle ecosystem credits ${record.id}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: paymentCents,
            },
            {
              accountId: 'other_income',
              direction: 'credit',
              amountCents: paymentCents,
            },
          ],
          onceKey,
        );
        cashChanged = true;
        settledEcosystemIds.push(record.id);
        pushNotice(
          notices,
          noticeIds,
          ecosystemSettlementNoticeId(record),
          clock,
          'ECOSYSTEM_CREDITS_SETTLED',
          `Ecosystem credits ${record.id} settled automatically for ${paymentCents} cents`,
        );
        return {
          ...ecosystemSettlementMarker(record, clock),
          status: 'expired' as const,
        };
      }
    }
    if (
      record.status === 'enrolled' ||
      record.status === 'pending' ||
      record.status === 'verified'
    ) {
      expiredEcosystemIds.push(record.id);
      pushNotice(
        notices,
        noticeIds,
        `NOTICE-ECOSYSTEM-EXPIRED-${record.id}`,
        clock,
        'ECOSYSTEM_RECORD_EXPIRED',
        `Ecosystem record ${record.id} reached the end of its contract`,
      );
      return { ...record, status: 'expired' as const };
    }
    return record;
  });
  if (expiredEcosystemIds.length > 0 || settledEcosystemIds.length > 0) {
    next = {
      ...next,
      ecosystemMarkets: {
        ...next.ecosystemMarkets,
        records: nextEcosystemRecords,
        lastUpdateYearIndex: clock.yearIndex,
        lastUpdateDay: clock.day,
      },
    };
  }

  const lots = next.landAuctions?.lots ?? [];
  const closedLots = closeExpiredLandAuctions(lots, clock.yearIndex, clock.day);
  for (const [index, lot] of closedLots.entries()) {
    if (lot.status !== lots[index]?.status && lot.status === 'closed') {
      closedAuctionIds.push(lot.id);
      pushNotice(
        notices,
        noticeIds,
        `NOTICE-AUCTION-CLOSED-${lot.id}`,
        clock,
        'LAND_AUCTION_CLOSED',
        `Land auction ${lot.id} closed without a winning bid`,
      );
    }
  }
  // A catalog lot the agent never bid on has no persisted record, so it never
  // entered closeExpiredLandAuctions. Close it from the catalog side and post
  // the same notice instead of silently leaving it "open" forever.
  const heldAuctionParcels = new Set(
    next.land.parcels.map((parcel) => parcel.parcelId),
  );
  const nowOrdinal = clock.yearIndex * 365 + clock.day;
  for (const auction of options.landAuctions?.auctions ?? []) {
    if (lots.some((lot) => lot.id === auction.id)) continue;
    if (heldAuctionParcels.has(auction.parcel_id)) continue;
    if (nowOrdinal <= auction.closes_day) continue;
    closedAuctionIds.push(auction.id);
    pushNotice(
      notices,
      noticeIds,
      `NOTICE-AUCTION-CLOSED-${auction.id}`,
      clock,
      'LAND_AUCTION_CLOSED',
      `Land auction ${auction.id} closed without a winning bid`,
    );
  }
  const renegotiations = next.landAuctions?.renegotiations ?? [];
  const expiredRenegotiations = expireRentRenegotiations(
    renegotiations,
    clock.yearIndex,
    clock.day,
  );
  for (const [index, request] of expiredRenegotiations.entries()) {
    if (
      request.status !== renegotiations[index]?.status &&
      request.status === 'expired'
    ) {
      expiredRenegotiationIds.push(request.id);
      pushNotice(
        notices,
        noticeIds,
        `NOTICE-RENEGOTIATION-EXPIRED-${request.id}`,
        clock,
        'RENT_RENEGOTIATION_EXPIRED',
        `Rent renegotiation ${request.id} expired without a decision`,
      );
    }
  }
  if (
    closedAuctionIds.length > 0 ||
    expiredRenegotiationIds.length > 0 ||
    lots.some((lot, index) => lot.status !== closedLots[index]?.status) ||
    renegotiations.some(
      (request, index) =>
        request.status !== expiredRenegotiations[index]?.status,
    )
  ) {
    next = {
      ...next,
      landAuctions: {
        ...next.landAuctions,
        lots: closedLots,
        renegotiations: expiredRenegotiations,
      },
    };
  }

  if (cashChanged) {
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  }
  next = postTaxDepreciationNight(next, clock);
  next = applyPendingAssetSaleGains(next, clock);
  next = applyPendingLandSaleGains(next, clock);
  if (notices.length !== next.notices.length) {
    next = { ...next, notices };
  }

  return {
    state: next,
    settledOptionIds,
    marginCallIds,
    expiredNegotiationIds,
    expiredEcosystemIds,
    settledEcosystemIds,
    closedAuctionIds,
    expiredRenegotiationIds,
  };
}

/** Push notice. */
function pushNotice(
  notices: NoticeState[],
  ids: Set<string>,
  id: string,
  clock: SimClock,
  code: string,
  message: string,
): void {
  if (ids.has(id)) return;
  ids.add(id);
  notices.push({
    id,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code,
    message,
  });
}
