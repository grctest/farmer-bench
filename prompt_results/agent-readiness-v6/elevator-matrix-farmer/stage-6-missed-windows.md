# Stage 6 — Missed windows

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `market-system.ts#applyDeliveryWindowMisses:743`; scheduler status tools | Night caller + read | source-verified |
| Reachable | scheduled deliveries in `state.scheduled` | state-derived | source-verified |
| Executed | Night system runs misses | live caller | source-verified |
| Effective | `deliveryMissPenaltyCents:729` posts penalty/standing | future settlement changed | source-verified |
| Observable | `DELIVERY_REQUIRED`, `DELIVERY_DEFERRED`, `SLOT_REQUIRED`, `NOT_AT_ELEVATOR` | specific, non-destructive | source-verified |
| Settled | penalty cash/receivable once; year-boundary bounded | source-verified |
| Repeatable | recovery path re-books slot | source-verified |

## Complete trace

At Night, `applyDeliveryWindowMisses` walks scheduled deliveries, applies penalty funds and receivable/cash effects through the ledger, and updates standing via `reputation.ts`. Rejection codes name the enabling tool and leave inventory intact. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
