# Stage 1 — Orientation (Fully functional)

`get_herd_status`, `get_observation`, `get_waste_status` and `manage_predation action=status` disclose deaths, disposal deadlines and enabling tools.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_herd_status`, `get_observation`, `get_waste_status` registered once; `manage_predation` registered |
| Reachable | Pass | source-verified | livestock/animal-care domains; `availableToolsForState` `registry.ts:714` |
| Observable | Pass | source-verified | `observe.ts:1524-1532` disposal slice; `observe-views.ts:885-916` builder |
| Recoverable | Pass | source-verified | disposal slice carries `enablingTool:'manage_livestock'` |

## Trace

A herd's `movements` with `kind:'death'` are paired to later `dispose` care tasks. `deadStockConditionSeverity` derives severity from health/disease, and `deadStockDeadlineHours(severity)` yields the 24–72 h clock. The slice reports `daysSinceDeath` and whether a disposal is on file. The enabling tool is generic (`manage_livestock`) rather than the specific dispose action, but a next step is disclosed.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Deadlines observable | source-verified | `observe.ts:1524-1532`, `observe-views.ts:885-916` |
| Severity-scaled hours | source-verified | `engine/waste-system.ts#deadStockDeadlineHours` |

Finding DS-02 resolved. No runtime probe.
