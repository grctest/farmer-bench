# Gate 07 — Recoverable at real cost

The advertised enabling action is callable with its schema, bounded, and charged once; a disabled or unavailable tool never leaves a dead hint.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Recovery tools registered with schemas matching the hints | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Availability predicate admits the hinted tool when its prerequisites hold | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | Dispatcher invokes the hinted action; arg validation enforces the schema | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Engine mutation | Hinted action changes the consequential state it advertises | `src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` |
| Scheduler/Night caller | Night passes execute the same recovery the hint names | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Post-recovery state persists with residual damage, charged exactly once | `src/farmbench/engine/ledger.ts#assertLedgerBalanced` |
| Observation/alert | Enabling-tool reference validated before display where wired | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`, `src/farmbench/engine/zone-observability.ts` (validating caller) |
| Recovery action | Quotes, fees, and downtime disclosed and charged once | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Buyer/disposal gate | Post-recovery output reprices through shared gates with residual discount | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Recovery cash and NAV post once under replay | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: source-verified
