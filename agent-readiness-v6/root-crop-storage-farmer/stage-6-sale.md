# Stage 6 — Sale

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`sell_spot` and supported direct/specialty paths: evening phase, delivery requirements, grade/storage-adjusted price, root quantity/value consumption, freight, lien/withdrawal gates, and cash posting. `sell_product` is not used for crop lots.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | sell_spot registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#REJECTED_PRICE_ARG_KEYS` | `lotId`, `quantity` admitted; caller price rejected |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | `sell_spot` invoke | uses `settledLotPriceCents`; no caller mark |
| Engine mutation | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `src/farmbench/engine/lender.ts#lienSaleGuard` | lot consumption, price, cash |
| Scheduler / Night caller | none (synchronous sale) | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | safe-integer quantity/value |
| Observation | `get_observation` | lot/grade/price visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | cash once |

## Positive path

`settledLotPriceCents` consumes the lot's recorded `valueCents` (harvest quality, grade, IP/malting premium) with a catalog-price floor and grade discount; `sellSpotLot` consumes the root lot and posts cash once, with delivery/freight and lien checks enforced by the same path.

## Negative / guard path

Wet/undelivered lots, liens, or caller price keys are rejected with specific codes; `sell_product` redirects crop products away from livestock settlement. Depleted lots return inventory-short errors.

## Findings

No stage-specific finding.
