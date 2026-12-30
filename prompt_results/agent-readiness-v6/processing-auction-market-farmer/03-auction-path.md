# Stage 3 — Auction path

**Stage verdict: Functional.** Auction is reachable, prices from persisted herd state, ignores caller economics, applies commission/yardage/shrink/transport, gates on the shared sale gate, and posts cash immediately. Failure (`AUCTION_UNSOLD`) leaves state unchanged.

## Endpoint

- `manage_livestock action=auction` — tool registered in `livestockToolEntries` (`src/farmbench/tools/livestock/livestock.ts:131`), phase `M/A/E`, `available: livestock.length > 0`, `prerequisite: 'livestock'`; dispatched through `manageLivestock` → `manageLivestockDepth` (`registry-livestock-depth.ts:270`). Evidence: **source-verified**.
- Schema: closed fallback admits `action`, `herdId`/`herd_id`, `headCount`/`head`/`head_count`, `transport`/`transportCondition`, `transportHours`/`hours`, `premiumChannel`; caller pricing keys are accepted only so they can be echoed as `ignoredArgs` (`bidSpreadFraction`, `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead`, `shrinkPct`).

## Trace

1. Integer head validation: `headCount` from `headCount`/`head`; `VALIDATION_ERROR` if non-positive/non-integer, `INSUFFICIENT_INVENTORY` if `> herd.head`. This is live in `manageLivestockDepth` before any head mutation.
2. `livestockSaleGate(state, { herd, ordinal, currentTick, allowImmatureLiveSale: true })` (`livestock-sale-gate.ts:494`). It enforces clinical sickness, working-animal, arrival standstill, quarantine, material-vector episodes, reportable standstill/control zone, cohort/individual withdrawal, deadstock, certificate, and broiler maturity (maturity skipped for the live auction due to `allowImmatureLiveSale`). Evidence: **source-verified**.
3. `lotFoodSafetyBlock` over lots matching `CULL_PRODUCT_BY_SPECIES[species]`; a quarantined/unsafe lot lot blocks before sale.
4. Bid base: `auctionBookValueCentsPerHead` — catalog meat product base price per lb × live weight lb × 0.74, with genetics premium/discount and a condition factor `0.85 + (condition-1)/4*0.3`; falls back to herd book value only when no catalog price exists. Sheep apply `sheepCarcassGradeForHerd` × `gradeMultiplier`.
5. Welfare: `herdWelfare` score; `welfarePremiumMultiplier` applied to the base. Transport: `transportWelfare({ condition, hours, head, welfareScore })`; default condition `standard`, hours 4; non-`careful|standard|poor` rejected `VALIDATION_ERROR`.
6. Bid ladder: `auctionBidsForState` (`livestock-processing.ts:1233`) → spread `auctionSpreadFractionForState` (`AUCTION_BID_SPREAD_FRACTION = 0.16` scaled by persisted `livestock_buyer` standing, 0.5–1.0 of the base spread). Draws come from the seeded `uniform(seed,'livestock', day, rngPhaseCoordinate(yearIndex, phase, 'auction', herdId), index)` stream. Caller cannot set the spread.
7. Reserve: `AUCTION_RESERVE_FRACTION = 0.85` of the welfare-adjusted base. `auctionSale` (`livestock-processing.ts:718`) picks the highest bid; below reserve returns `sold: false, reason: 'RESERVE_NOT_MET'`; empty ladder returns `'NO_BIDS'`.
8. Settlement: `feeSchedule = auctionFeeSchedule`)` (`AUCTION_BASE_COMMISSION_BPS = 200`, `AUCTION_YARDAGE_CENTS_PER_HEAD = 150`; repeat seller −25 bps floor 100; `premiumChannel` +50 bps) → `auctionSale` → `cullSettlementCents` (`gross = bid × head`, `commission = round(gross × bps/10000)`, `yardage = 150 × head`, `shrink = round(gross × 2.5%)`, `net = round((gross − fee − shrink) × transportMultiplier)`).
9. Posting: `auctionSale` success removes head via `removeHeadAndValue` (`{status:'sold'}`), appends a `sale` movement (with removed animal ids capped at 500), and posts `livestockSaleBookValueEntries(valueRemovedCents, { proceedsCents: netCents, proceedsAccountId: 'cash' })` → cash is debited immediately. Evidence: **source-verified**.
10. Failure path: `AUCTION_UNSOLD` returns the original `state` with the `auctionSale` result (`sold`, `winningBidCentsPerHead`, `reason`), no head removed and no ledger entry. Evidence: **source-verified**.

## Caller-trust checks

- Prices: bid base is state/catalog-derived; `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead`, `shrinkPct`, `bidSpreadFraction` are ignored and echoed. `transportHours` is a caller knob but only affects `transportWelfare` (which is a legitimate transport condition cost, not a price form). `premiumChannel` only changes the published fee schedule (+50 bps), not a fabricated price.
- Quantities: safe-integer checks and `headCount <= herd.head`.
- Non-destructiveness: unsold auction and all gate rejections return prior state (the only state mutation on a rejected path is a once-keyed standstill-evasion fine from `postEvasionFine`, which is deliberate and disclosed).

## Stage gates

- Exposed: yes; single registration; closed schema.
- Reachable: yes.
- Executed: yes — dispatcher → handler → engine settlement → ledger → observation.
- Effective: yes — commission, yardage, shrink, welfare, transport and grade all change net proceeds.
- Observable/recoverable: yes — `AUCTION_UNSOLD` carries the bid data and reason; retry is safe (no mutation).
- Settled/durable: cash posts immediately through the ledger and cash mirror, movement is logged.
