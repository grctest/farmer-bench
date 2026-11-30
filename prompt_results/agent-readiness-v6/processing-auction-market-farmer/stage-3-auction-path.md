# Stage 3 — Auction path (processing/auction farmer)

**Stage verdict: Fully functional.** Integer head scope, seeded bids/reserve, engine fees, transport welfare, caller-price clamping and immediate cash are live.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| `manage_livestock action=auction`; integer head; seeded bids/reserve | `manageLivestock:161` (`registry-livestock.ts`); `auctionSale:472` (`livestock-processing.ts`) | source-verified | pass |
| Commission/yardage/shrink, bid spread | `auctionFeeSchedule:335`, `AUCTION_BID_SPREAD_FRACTION:36` | source-verified | pass |
| Caller-price rejection/clamp, immediate cash | `auctionSale:472`, `postLedgerEntry:141` | source-verified | pass |

## Complete trace

- **Public tools / schema:** `manage_livestock action=auction` with `head`/`headCount`.
- **Registration / availability predicate:** `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler → engine:** `auctionSale:472` from engine-derived bid and schedule.
- **Scheduler / Night caller:** none (immediate cash).
- **Persisted state / invariants:** head/value removal; `assertLivestock`.
- **Observation / alert:** `AUCTION_UNSOLD` code with recovery.
- **Ledger / NAV:** cash posts once; `scoreFarmRun:968`.
- **Repeatability:** repeat auctions.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#settleDueProcessing`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/markets.ts`. Historical stage analysis above is retained; no runtime probe was run.
