# Gate 07 — Recoverable at real cost

Every remedy is reachable, bounded, and charged once; none restores full value free or erases history, though the missed-window scar is implicit rather than stamped.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Treat, clean, repair, dry, replant, cull, and dispose tools all registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | State-gated availability; withdrawal and residue keep gates closed until cleared | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` |
| Handler | Completion handlers post one bounded gain per job/order/course | `src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` |
| Engine mutation | Repair gain, drying regrade, and cull apportionment are bounded and priced | `src/farmbench/engine/machinery.ts#repairValueGainCents`, `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Scheduler/Night caller | Resume/replant decisions run through the ordered carry-over path | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Residual condition, grade, and history remain after the bounded gain | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` |
| Observation/alert | Cost, bounded gain, and residual damage disclosed together | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Retries cannot double-charge, double-heal, or clear a gate for free | `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Buyer/disposal gate | Net repair value and post-dry grade set the re-sale with residual discount | `src/farmbench/engine/machinery.ts#repairNetNavCents`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Recovery cash posts once; residue bucket caps credit, floors write-down | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` |

Verdict: **Partially functional**

Evidence class: source-verified / MISSING — no explicit missed-window debit stamp; the lost agronomic window persists only implicitly through season timing (`gddForDay`, order windows), not as its own persisted scar.
