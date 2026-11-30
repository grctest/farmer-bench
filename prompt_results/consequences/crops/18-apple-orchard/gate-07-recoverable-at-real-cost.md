# Gate 07 — Recoverable at real cost (apple orchard block (`apple`))

Gate 7 passes only when prune, thin, harvest, sell, and remove are reachable, bounded, and charged once with no silent restoration of full grade, yield, or establishment value.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Prune, thin, harvest, sell, and remove are all reachable paid actions | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries |
| Registration/availability predicate | Owner-hour cap fails safely at the cap | src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate |
| Handler | Each recovery posts once through the shared work path | src/farmbench/engine/perennial-blocks.ts#applyBlockWork |
| Engine mutation | Recovery never silently restores full grade, yield, or establishment value | src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor |
| Scheduler/Night caller | No Night auto-recovery; all recovery is work-order driven | src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts |
| Persisted state | Residual condition and history preserved after recovery | src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents |
| Observation/alert | Post-recovery views show residual damage and history | src/farmbench/engine/perennial-blocks.ts#perennialBlockView |
| Recovery action | Remove at resale basis only; no undepreciated salvage | src/farmbench/engine/perennial-blocks.ts#removeBlock |
| Buyer/disposal gate | Liened lots still gated after recovery | src/farmbench/engine/perennial-blocks.ts#lienSaleGuard |
| Ledger/NAV settlement | Care, harvest, sale, and removal each post once | src/farmbench/engine/ledger.ts#postLedgerEntry |

Verdict: Partially functional

Evidence class: source-verified
