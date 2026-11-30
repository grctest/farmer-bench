# Gate 10 — Repeatable and economical

A second season terminates without harness faults and guard paths fail safely, with
support costs separated from viability and contamination paths excepted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Stale field links, forged ids, wrong power sizing and wrong sensor fields rejected or priced | `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` (kind allow-list), `src/farmbench/engine/power-system.ts#reportGridOutage` (range check) |
| Registration/availability predicate | Availability predicates gate tools before charging (power, field, asset existence) | `src/farmbench/engine/power-system.ts#powerAvailable`, `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` |
| Handler | Misconfigured requests return codes with unchanged state | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` |
| Engine mutation | Unpowered automation rules skip safely instead of faulting the run | `src/farmbench/engine/automation.ts#runNightAutomations` |
| Scheduler/Night caller | Fixed canonical system order; missing/extra systems throw rather than diverging silently | `src/farmbench/engine/tick.ts#runTick` (`CANONICAL_SYSTEM_ORDER` per `lat.md/navigation.md`) |
| Persisted state | Terminal state carries bankruptcy/owner-death short-circuit | `src/farmbench/engine/facade.ts#endPhase` (per `lat.md/navigation.md`) — committed-artifact |
| Observation/alert | Guard rejections name the enabling tool for the next round | `src/farmbench/engine/observe-alerts.ts` (enabling-tool map) |
| Recovery action | Inspection, service, maintenance and decommission support costs publish separately from enterprise margin | `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears`, `src/farmbench/engine/automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` |
| Buyer/disposal gate | Forced-liquidation NAV reported separately from holding NAV | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Score carries opening and terminal bases across seasons | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Contamination economy | MISSING — no runoff-contamination cost path exists to separate | MISSING |

Verdict: Partially functional
Evidence class: source-verified
