# Stage 2 — Locking price

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `markets.ts#sign_marketing_contract/#price_hta`, M/A/E | one entry each | source-verified |
| Reachable | `contractId`/`lotId` admitted; buyer/crop eligibility | state-derived | source-verified |
| Executed | `marketing-contracts.ts#signForwardContract:398` | live mutation | source-verified |
| Effective | `forwardOfferPriceCents:382`, `FORWARD_TERM_BANDS`, `CONTRACT_FEE_BANDS` | bounded basis/floor/fee | source-verified |
| Observable | `get_market_standing`/contract read | visible | source-verified |
| Settled | one ledger posting; unique contract ids | source-verified |
| Repeatable | duplicate ids rejected | source-verified |

## Complete trace

`sign_marketing_contract` handles forward/deferred-pay/HTA/basis/min-price variants via `signForwardContract`, with engine offer price, bounded basis/floor, fee bands, capacity/moisture terms, delivery slot/day and committed quantity. `price_hta` reprices an open HTA from the engine mark. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
