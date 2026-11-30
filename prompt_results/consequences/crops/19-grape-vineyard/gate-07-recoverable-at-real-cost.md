# Gate 07 — Recoverable at real cost (grape vineyard block)

Prune, thin, harvest, sell, and remove are reachable, bounded, and charged once; no action silently restores full grade, yield, or establishment value.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Paid prune (28,000¢/ac) and thin (26,000¢/ac) in-window only | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`; `#thinFruit`; `src/farmbench/tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS` |
| Registration/availability | Once-per-year guards and owner-hour cap bound recovery | `PRECONDITION_FAILED` on repeat care; `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate` |
| Handler | Harvest bounded to one real lot per year | `ALREADY_HARVESTED` + `DUPLICATE_LOT` guards in `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Engine mutation | Prune clears frost injury but never rewrites yield history | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` (stamp patch only) |
| Scheduler/Night caller | No free restoration path exists in Night or scheduler seams | No un-charge recovery caller found (source-verified absence) |
| Persisted state | Residual history (biennial mean, skipped years) survives recovery | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` history filter |
| Observation/alert | Recovery blockers (funds/hours/window) fail safely with codes | `INSUFFICIENT_FUNDS`; `OWNER_HOURS_EXCEEDED`; `PRECONDITION_FAILED` |
| Recovery action | Paid disposal clears refused lots at 2,500¢ with no revenue | `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot`; `#FRUIT_DISPOSAL_COST_CENTS` |
| Buyer/disposal gate | Removal releases resale basis only, never undepreciated cost | `src/farmbench/engine/perennial-blocks.ts#removeBlock` (`salvageBasis: structure-resale`) |
| Ledger/NAV settlement | Each recovery posts exactly one balanced ledger entry | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified.
