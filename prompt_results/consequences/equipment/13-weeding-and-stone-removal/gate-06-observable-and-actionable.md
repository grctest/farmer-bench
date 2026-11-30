# Gate 06 — Observable and actionable

Weed, calibration, service and machinery states disclose cause, ids, deadlines and
recovery in time; stone-alert enabling tools are only partly traced.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status tools surface machinery, upkeep, field and stone risk | `src/farmbench/tools/registry/machinery.ts#get_machinery_status`, `src/farmbench/tools/registry/finance.ts#get_upkeep` |
| Registration/availability predicate | Alert-to-tool map registers recovery per notice code | `src/farmbench/engine/observe-alerts.ts#MACHINE_BREAKDOWN` → `repair_machine`; `CULTIVATOR_DEPTH_UNCALIBRATED` → `calibrate_equipment` |
| Handler | Observation builder assembles cause, severity, ids and deadline | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | Alerts derive from persisted seedbank/stone/condition, not caller labels | `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` |
| Scheduler/Night caller | Night passes publish weed, service-due, cold-exposure and gelling notices | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Per-field bruise risk and after-pick risk published (recovery surfaced) | `src/farmbench/engine/observe-views.ts#stoneBruiseRiskPct` (`stoneBruiseRiskAfterPickPct`) |
| Observation/alert | Grounding-threshold warning names service before the order stops | `src/farmbench/engine/observe-alerts.ts#MACHINE_GROUNDED` |
| Recovery action | Every mapped alert names its tool: repair, calibrate, lay-up, refuel, resume | `src/farmbench/engine/observe-alerts.ts` (enabling-tool map) |
| Buyer/disposal gate | Dockage and ceiling visible before harvest/sale decisions | `src/farmbench/engine/observe-views.ts#stoneCeilingByCrop` |
| Ledger/NAV settlement | Upkeep debt visible via upkeep/finance views | `src/farmbench/tools/registry/finance.ts#get_upkeep` |
| Stone-alert tooling | PARTIAL — after-pick risk implies recovery, but a dedicated stone-alert enabling tool was not traced | PARTIAL — committed-artifact |

Verdict: Partially functional
Evidence class: source-verified
