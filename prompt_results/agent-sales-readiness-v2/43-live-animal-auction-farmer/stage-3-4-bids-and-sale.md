# Stages 3-4: Bids and Sale

## Stage 3 — Bids

Design intent: sealed bids must come from a live ladder with a state-derived spread, not a caller spread.

| Field | Trace |
|---|---|
| Public tool/action & schema | `auctionBidsForState(state, {head, priceCentsPerHead, seedDraws, bidders?})` (engine/livestock-processing.ts:1191-1205) returns `{bids, spreadFraction}`. `auctionBidsFromPrice` (:1178-1185) is the fixed-spread variant and is called by the `get_auction_quote` read tool (tools/registry/quotes.ts:31, :511-592, call at :574); enhancement pass: the original "no internal caller (F43-3)" claim was wrong and F43-3 is invalidated. |
| Registration / availability | Internal. |
| Handler | Called at registry-livestock-depth.ts:403-407 with `seedDraws` from `uniform(seed,'livestock',day,rngPhaseCoordinate(...),index)` (:359-373). |
| Engine mutation | None. |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Spread is `auctionSpreadFractionForState(state)` (:466-477), derived from persisted buyer standing and bounded around `AUCTION_BID_SPREAD_FRACTION` (0.16, :44). |
| Observation/alert | `spreadFraction` returned as `appliedBidSpreadFraction` (:479). |
| Ledger/NAV settlement | n/a |
| Source symbol | engine/livestock-processing.ts:1191 |
| Evidence class | source-verified |

Result: the live outlet consumes a state-derived sealed-bid ladder.

## Stage 4 — Sale

Design intent: resolve a winner and apply commission, shrink and yardage to cash.

| Field | Trace |
|---|---|
| Public tool/action & schema | `auctionSale(AuctionInput)` (engine/livestock-processing.ts:677-769). Inputs: head, bids, reserve, commissionBps, shrinkPct, transportPayoutMultiplier, yardageCentsPerHead. |
| Registration / availability | Internal; called at registry-livestock-depth.ts:412-420. |
| Handler | :677 |
| Engine mutation | Highest bid wins; `cullSettlementCents` (:589-643) computes commission = gross×bps/10000, yardage = perHead×head, shrink = gross×shrinkPct/100, net = (gross − fee − shrink)×payoutMultiplier. The tool posts `netCents` to cash and removes head/value. |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | `removeHeadAndValue` reconciles removed value with remaining herd value. |
| Observation/alert | `settlement` breakdown and `appliedFees` (:487-491) expose commission, shrink and yardage. |
| Ledger/NAV settlement | Cash debit / livestock_sales credit of `netCents`, plus book-value entries (registry-livestock-depth.ts:447-460). |
| Source symbol | engine/livestock-processing.ts:677 |
| Evidence class | source-verified |

Result: commission, shrink and yardage all reduce the cash posted. The bid is state-derived and caller `commissionBps`/`shrinkPct`/`yardageCentsPerHead`/`bidSpreadFraction` are ignored and echoed (registry-livestock-depth.ts:384-390).
