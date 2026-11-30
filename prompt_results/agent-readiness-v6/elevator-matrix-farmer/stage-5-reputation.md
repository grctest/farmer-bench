# Stage 5 — Reputation

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `market-channels.ts#get_market_standing`; `community.ts#get_reputation` | one entry each, `*` | source-verified |
| Reachable | state-derived buyer score | no caller score | source-verified |
| Executed | `logistics.ts:1662` live call | price changed by standing | source-verified |
| Effective | `reputation.ts#recordSaleReputation/#getReputationScore` | future terms affected | source-verified |
| Observable | standing tool + ticket | visible | source-verified |
| Settled | cash delta from standing | source-verified |
| Repeatable | repeat sale uses updated score | source-verified |

## Complete trace

Sale/default/delivery-miss effects feed `recordSaleReputation`; `applyReputationTermsToSettlement` (`elevator.ts:1184`) is called from `logistics.ts:1662`, so standing reaches posted price/cash in the same settlement that emits the ticket. `deliveryMissPenaltyCents` also uses buyer score. Finding: **V30-01 FIXED** (wrapper `elevatorSettlementWithReputation` remains unused but non-material).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
