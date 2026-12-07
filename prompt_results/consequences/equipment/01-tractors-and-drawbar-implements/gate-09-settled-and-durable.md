# Gate 9 — Settled and durable

## Trace tuple

| Field | Value |
|---|---|
| Ledger symbols | `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]`, `[[src/farmbench/engine/ledger.ts#hasLedgerOnceKey]]`, `[[src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry]]` |
| Once keys | `machine-fire-loss:<eventId>`, `spill-cleanup:<machineId>:<onsetTick>`, `pivot-fire-exposure:<eventId>`, repair `lastRepairKey` |
| NAV | `[[src/farmbench/engine/scoring.ts#computeNav]]`, `[[src/farmbench/engine/scoring.ts#forcedLiquidationNav]]`, `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]` |
| Evidence class | source-verified (once-key guards) / unverified (replay, snapshot, year rollover) |

## Assessment

Passes by construction for fire/spill/repair: the journal is checked before any
cash or condition write (`machinery-system.ts:1739-1752`, `2051-2054`), so a
duplicate hook or replay cannot double-post. Fuel service and maintenance post
through `applyEffects` exactly once per triggering pass.

Not verified in this pass: actual snapshot/replay and year-boundary durability of
machinery NAV and repair debt (no runtime probe authorized).
