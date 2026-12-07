# Stage 7 — Florist sale (direct + specialty)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `sell_direct`, `sell_product`, `get_market_channels`, `get_market_standing` registered | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` |
| Reachable | Pass | `florist_direct` accepts `cut_flowers`/`sunflower_flowers`; `flower_cull` accepts cull | `src/farmbench/catalog/data/markets/markets.json:100-132` |
| Executed | Pass | channel unit/grade gates then settlement | `src/farmbench/engine/direct-channels.ts#channelSaleUnit`, `#channelAcceptsGrade` |
| Effective | Pass | price from engine quote, caller price ignored | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:474` |
| Observable/recoverable | Pass | standing, capacity, accepted grades disclosed | `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`, `#directPremiumPct` |
| Settled/durable | Pass | one-time inventory consumption and cash posting | `src/farmbench/engine/market-sale-paths.ts` |
| Repeatable/economical | Not verifiable | premium scaled by standing; catalog estimate/low | `src/farmbench/engine/direct-channels.ts#directPremiumPct:92-98` |

## Trace
- **Tool/schema:** `sell_direct` with channel, lot id, quantity; caller price/grade aliases reported as ignored.
- **Registration/availability:** both channels single entries; florist morning slot, cull afternoon.
- **Handler:** market-channels sale handler (`market-channels.ts:540-772`).
- **Engine mutation:** consumes bunch inventory once; credits cash or receivable.
- **Scheduler/Night caller:** delivery bookings; florist specialty settlement at `deliveryDay`.
- **Persisted state/invariants:** lot consumption, buyer standing, capacity counter `channel:crop:unit`.
- **Observation/alert:** `get_market_channels`; specialty `saleConditionProvenance` discloses cooler setpoints (`markets-specialty.ts#saleConditionProvenance`).
- **Ledger/NAV:** cash/receivable posts; specialty premium per bunch.
- **Source symbol:** `src/farmbench/engine/direct-channels.ts`.

## Stage verdict
**Partially functional.** Florist and cull outlets enforce unit, grade, standing and capacity, and the specialty florist programme exists (`specialty-contracts.ts:1010-1038`, `allowedCropIds` both flower ids, `unit: bunch`). The premium field is still bushel-named (FF-05).
