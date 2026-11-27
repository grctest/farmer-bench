# Stage 1 — Orientation (precision agronomy)

**Stage verdict:** Partially functional.

**Scope:** `get_field_status`, `get_zone_detail`, `get_climate`, `get_advice`, `get_value_of_information`, `get_observation`: field/zone truth, information freshness, sensor coverage, trial confidence and next enabling tool without hidden-state leakage.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` | source-verified | Read tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Read-only. |
| Handler | `src/farmbench/engine/info-network.ts#adviceObservation` (297) | source-verified | Coarse error band, no hidden truth. |
| Engine mutation | `src/farmbench/engine/zone-observability.ts` | source-verified | Zone views; modified in working tree. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Information aging passes. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Read re-validated. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` (1463) | source-verified | Enabling tools named. |
| Ledger / NAV / scoring | `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (681) | source-verified | `soil_test` lever present. |

## Positive path

Zone detail, advice with an error band, value-of-information and observation expose actionable information without publishing hidden truth; `noticeEnablingTool` strips embedded actions through the new `parseToolReference`.

## Negative / guard path

`validateToolReference` and `registeredToolNames` in `enabling-tool-integrity.ts` have no callers, so enabling-tool strings are not checked against the live registry (PRC-02). Under `standard`, climate read availability is source-verified as limited and was not probed.

## Findings

- PRC-02 (Medium): unwired enabling-tool validator — [findings-and-fixes.md](findings-and-fixes.md).
