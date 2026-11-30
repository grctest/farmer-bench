# Gate 02 — immediate-and-stateful

Immediate and stateful — the first material effect changes persisted quantity, quality, condition, contamination, inventory, capacity or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Same harvest/configure/unload tools as Gate 01 | harvest work-order schema |
| Registration/availability predicate | Wrong header/crop refused or loss-applied at order validation | `src/farmbench/engine/harvest.ts#headerMismatchAtOrder`; `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Handler | `applyHarvestCompletion` persists lot + tank + wear mutations on first effect | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | Mismatch loss pct + dockage rate; rotor/cracked loss from settings windows; rock damage cents | `src/farmbench/engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT`; `src/farmbench/engine/machinery.ts#combineRotorLossPct`; `#crackedGrainDockPct`; `#ROCK_INGESTION_DAMAGE_CENTS` |
| Scheduler/Night caller | Completion + Night hooks converge on deterministic lot ids | deterministic lot-id path |
| Persisted state | Order/field/lot/storage/safety/liability state mutated on first material effect | lot + tank + wear + moisture state |
| Observation/alert | Mismatch/loss/rock/tank observations raised with cause and ids | harvest observations |
| Recovery action | Unload frees tank bu; reconfigure corrects pairing | `unload_grain` handler; `checkMachineConfigure` |
| Buyer/disposal gate | Downgraded lots carry loss/dockage truth immediately | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | First-effect ledger postings via `postHarvestLedger` | `src/farmbench/engine/crop-completion-harvest.ts#postHarvestLedger` |

Verdict: Partially functional

Evidence class: source-verified
