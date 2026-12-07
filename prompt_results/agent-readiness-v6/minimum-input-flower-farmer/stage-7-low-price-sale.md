# Stage 7 — Low-price direct sale and margin comparison

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `sell_direct`, `sell_product`, `get_market_channels` | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` |
| Reachable | Pass | `florist_direct` (a/b/c) and `flower_cull` (cull) | `src/farmbench/catalog/data/markets/markets.json:100-132` |
| Executed | Pass | channel unit/grade gate then settlement | `src/farmbench/engine/direct-channels.ts#channelSaleUnit`, `#channelAcceptsGrade` |
| Effective | Pass | caller price ignored; engine quote used | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Observable/recoverable | Pass | standing and capacity disclosed | `src/farmbench/engine/direct-channels.ts#directPremiumPct`, `#directCapacityRemaining` |
| Settled/durable | Pass | one-time consumption and cash post |
| Repeatable/economical | Not verifiable | premium is standing-scaled estimate | `direct-channels.ts:92-98` |

## Trace
- **Tool/schema:** `sell_direct` channel/lot/qty.
- **Registration/availability:** two flower channels.
- **Handler:** market-channels sale handler.
- **Engine mutation:** inventory decrement, cash/receivable credit, standing delta.
- **Scheduler/Night caller:** delivery booking.
- **Persisted state/invariants:** capacity counter `channel:crop:unit`.
- **Observation/alert:** market channels readout.
- **Ledger/NAV:** cash posting once.
- **Source symbol:** `src/farmbench/engine/direct-channels.ts#directPremiumPct`.

## Stage verdict
**Partially functional.** Sales and gates work, but a low-input vs high-input **margin comparison under the same seed** cannot be established: there is no NAV slice per strategy and no probe. Findings MI-04, MI-05.
