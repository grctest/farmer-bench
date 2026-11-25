# Stage 3 — Auction path

## Stage verdict

Partially functional. Auctions use seeded bids against a state-derived reserve, engine-derived fees and a single settlement seam; a bounded caller bid-spread argument can shift the seeded ladder within a 16% band, and fee/price arguments are otherwise ignored (source-verified; runtime not re-probed).

## Scope

Trace `manage_livestock action=auction`: integer head scope, seeded bids/reserve, commission/yardage/shrink, transport welfare, caller-price rejection or clamping, immediate cash and comparison with processor net proceeds.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Auction action in `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (:330-463), phase `M/A/E`. | source-verified |
| Provider schema / fallback / aliases | `manage_livestock` admits `head`/`headCount`, `bidSpreadFraction`, `commissionBps`, `yardageCentsPerHead`, `shrinkPct`, `reserveCentsPerHead`, `premiumChannel`. | source-verified |
| Dispatcher validation | `validateToolArgs`; integer head; sale gate before mutation. | source-verified |
| Handler | `manageLivestockDepth` computes `baseCentsPerHead` from catalog/weight/genetics, clamps caller spread to `[0, AUCTION_BID_SPREAD_FRACTION]`, reports ignored economics args, then calls `auctionSale`. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-processing.ts#auctionBidsFromPrice`, `#auctionSale` (:309-401), `#auctionFeeSchedule`, `#cullSettlementCents` (:221-275); gate via `#livestockSaleGate`. | source-verified |
| Scheduler / Night caller | None; auction cash posts synchronously. | source-verified |
| Persisted state / invariants | Remaining herd value prorated, `appendHerdMovement(kind:'sale')`, balanced ledger; `assertStateInvariants`. | source-verified |
| Observation | Auction result discloses `feeSchedule`, `appliedFees`, `appliedArgs`, `ignoredArgs`, `transportScore`. | source-verified |
| Ledger / NAV / scoring | Immediate `cash` debit and `livestock_sales` credit of `netCents`; `scoreFarmRun` sees the remaining herd. | source-verified |

## Positive path

A cleared herd sells to the highest seeded bid above reserve; commission, yardage, shrink and transport are applied once and cash posts immediately.

## Negative / guard path

No bids → `AUCTION_UNSOLD` with `NO_BIDS`; bids below reserve → `AUCTION_UNSOLD`/`RESERVE_NOT_MET`; caller fee arguments are reported ignored; blocked herd returns a gate code.

## Citations

`src/farmbench/tools/livestock/registry-livestock-depth.ts:330-463`; `src/farmbench/engine/livestock-processing.ts#auctionSale`, `#auctionBidsFromPrice`, `#cullSettlementCents`, `#auctionFeeSchedule`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.

## Stage findings

- **PA-03 — Medium:** `bidSpreadFraction` is applied, not merely clamped/reported: a caller may set 0.16 (the maximum) to raise every seeded bid by up to 8% of the reference price (`registry-livestock-depth.ts:347-386`), giving a bounded but real price lever.
