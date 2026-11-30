# Gate 07 — Recoverable at real cost (cherry)

Prune, thin, harvest, sell, and remove are reachable, bounded, and charged once; nothing silently restores full grade, yield, or establishment value.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | Paid actions charge 4/2/2/3/2 owner hours and per-acre cash costs | `src/farmbench/tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS`, `#chargePerennialHours` |
| Registration/availability predicate | Insufficient funds and owner-hour exhaustion reject before mutation | `INSUFFICIENT_FUNDS`, `OWNER_HOURS_EXCEEDED` with `end_day` recovery |
| Handler | Duplicate-year care and duplicate harvest/sale reject without double effects | `ALREADY_HARVESTED`, `DUPLICATE_LOT`, `PRECONDITION_FAILED` guards |
| Engine mutation | Prune clears frost injury and stamps the year; history and age are never rewritten | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` |
| Scheduler/Night caller | No free scheduled recovery found; all recovery passes through paid tools | Searched scheduler/Night paths |
| Persisted state | Residual damage persists: biennial history and skipped markers survive recovery | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` history term |
| Observation/alert | Window disclosure on rejections tells the agent when recovery reopens | `src/farmbench/tools/registry/perennial-blocks.ts#careWindowData` |
| Recovery action | Removal is the block-level exit, paying worn-structure salvage only | `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Buyer/disposal gate | Disposal costs 2,500c and mints no revenue; refusal cannot be bypassed by relabeling | `src/farmbench/engine/perennial-blocks.ts#FRUIT_DISPOSAL_COST_CENTS`, `#FRUIT_QUALITY_REFUSAL_CODE` |
| Ledger/NAV settlement | Each recovery posts exactly one balanced ledger line pair | `src/farmbench/engine/ledger.ts#postLedgerEntry` via `#applyBlockWork` |

Verdict: Partially functional
Evidence class: source-verified; frost-injury recovery is implemented but its trigger is unwritable (F-CH-01).
