# Gate 05 — Persistent (Cherry orchard (`cherry`))

Gate 5 passes only when care stamps, yield history of at most four records, block age, structure condition and resale, and unharvested status survive their documented ticks, phases, and years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Rollover must preserve stamps, history, age, condition, and unharvested status | src/farmbench/engine/perennial-blocks.ts#recordBlockYield |
| Registration/availability predicate | Persistence is engine-owned | src/farmbench/engine/state/types.ts |
| Handler | Harvest and record handlers guard one real yield record per year | src/farmbench/engine/perennial-blocks.ts#harvestBlock |
| Engine mutation | Care stamps, yield history of at most four, block age, structure condition and resale | src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY; src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents |
| Scheduler/Night caller | Stale prune and thin stamps roll into next-year alerts; monthly wear persists on the structure | src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts; src/farmbench/engine/finance/household-night.ts#structuresWearNight |
| Persisted state | Last prune and thin year, yield history, age, condition, unharvested status | src/farmbench/engine/perennial-blocks.ts#perennialBlockView |
| Observation/alert | Post-rollover alerts preserve overdue state | src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts |
| Recovery action | No rollover credit; next-year care charged fresh | src/farmbench/engine/perennial-blocks.ts#applyBlockWork |
| Buyer/disposal gate | Unsettled lots and liens persist across the boundary | src/farmbench/engine/perennial-blocks.ts#lienSaleGuard |
| Ledger/NAV settlement | Ledger and NAV survive snapshots, replay, and rollover | src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/scoring.ts#forcedLiquidationNav |

Verdict: Partially functional

Evidence class: source-verified
