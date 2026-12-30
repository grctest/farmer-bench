# Constants

## Scope

Are `AUCTION_BASE_COMMISSION_BPS` and `AUCTION_RESERVE_FRACTION` actually consumed by the sale path?

## Verdict

**Yes for the mechanics, with one doc-anchor problem.** Both constants reach the live
settlement and change the result. `AUCTION_RESERVE_FRACTION` is, however, a module-private
`const` in `registry-livestock-depth.ts`, even though `lat.md` references it as a published
symbol (`tool-plumbing#AUCTION_RESERVE_FRACTION`).

## Source trace (source-verified)

| Constant | Definition | Consumer | Effective |
|---|---|---|---|
| `AUCTION_BASE_COMMISSION_BPS` | `src/farmbench/engine/livestock-processing.ts:91` = 200 | `auctionFeeSchedule` (`:581-590`) → `registry-livestock-depth.ts:389` → `auctionSale` `commissionBps` → `cullSettlementCents` | yes — probe commission 11¢ on 538¢ = 200 bps |
| `AUCTION_RESERVE_FRACTION` | `src/farmbench/tools/livestock/registry-livestock-depth.ts:90` = 0.85 (module-private) | `registry-livestock-depth.ts:422-423` → `reserveCentsPerHead` | yes, but unreachable as a miss (see stage 6) |
| `AUCTION_SHRINK_PCT` | `registry-livestock-depth.ts:89` = 2.5 (module-private) | `registry-livestock-depth.ts:431` → `auctionSale shrinkPct` | yes — probe shrink 13¢ on 538¢ = 2.4 % |
| `AUCTION_YARDAGE_CENTS_PER_HEAD` | `engine/livestock-processing.ts:94` = 150 | `auctionFeeSchedule` → `registry-livestock-depth.ts:389` | yes — 150¢/head |
| `AUCTION_BID_SPREAD_FRACTION` | `engine/livestock-processing.ts:43` = 0.16 | `auctionBidsFromPrice`, `auctionSpreadFractionForState` | yes — live spread 0.136 (standing 70) |

Documented claims that match the code:

- `lat.md/livestock-systems.md` (`Movement, processing, and reportables`) — "`AUCTION_BASE_COMMISSION_BPS`
  is `200` with `150` cents/head yardage". Matches.
- `lat.md/tool-plumbing.md` (`Livestock sales and processing`) — "`AUCTION_RESERVE_FRACTION`
  (0.85 of book value) and `AUCTION_SHRINK_PCT` (2.5) are engine-owned while caller
  bid/reserve/commission/shrink values are echoed as ignored". Matches behaviour.

## Defects

- `AUCTION_RESERVE_FRACTION` is not exported, so the `lat.md` anchor
  `[[src/farmbench/tools/livestock/registry-livestock-depth.ts#AUCTION_RESERVE_FRACTION]]`
  names a private symbol.
- `AUCTION_SHRINK_PCT` is defined in the tool module instead of the engine; the engine
  constant `AUCTION_BASE_COMMISSION_BPS` is in `engine/livestock-processing.ts`, so fee
  constants are split across layers.
- The reserve constant is never surfaced to the agent (see stage 1).

## Fixes

- Export `AUCTION_RESERVE_FRACTION` and `AUCTION_SHRINK_PCT` from
  `src/farmbench/tools/livestock/registry-livestock-depth.ts` (or better, move all four
  auction constants to `engine/livestock-processing.ts` and export them).
- Add a `reserveCentsPerHead`/`reserveBasis` echo on the auction result so the applied
  `0.85 × book` is observable.
- Add a unit test that pins `AUCTION_RESERVE_FRACTION` against the live handler result.
