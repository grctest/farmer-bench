# Stage 1 — Orientation (planting-window farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Orientation tools expose GDD, soil temperature, predicted flowering, local frost/rain, optimum windows and replant feasibility before the deadline.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_field_status` (`*`, read-only) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_field_microclimate` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_weather_forecast` (`*`) | `observe.ts#observeToolEntries` | source-verified |
| `get_crop_guide` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_replant_advice` (`*`) | `observability.ts#getReplantAdvice:2448-2519` | source-verified |
| Dispatcher/schema gates | `registry.ts#TOOL_REGISTRY/providerVisibleTools/exportToolSchemas/availableToolsForState`; `tool-validation.ts#validateToolArgs`; `dispatcher.ts#invokeTool` | source-verified |

## Complete trace

- **Public tool/action & schema:** all five are `phase:'*'`, `domain:'observe'`/`'field_work'`-adjacent read tools, provider-visible with definitions in the named registries. `get_replant_advice` description at `observability.ts:2456-2457`.
- **Registration & availability:** single entry each; `availableToolsForState` filters by phase/domain, all are `*`.
- **Handler:** `getReplantAdvice` resolves field via `readField`, prefers caller `plantingDay`/`rainMmLast48h` (V28-02) over persisted stand truth (`:2469-2488`).
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** none required for observation.
- **Persisted state/invariants:** reads `field.cropStand`, `field.soil`, `state.clock`; no mutation.
- **Observation/alert:** returns `replantRecommended`, `replantFeasible`, `crustLossPct`, `enablingTool:'plant'` (`:2501-2515`).
- **Ledger/NAV settlement:** none (read-only).
- **Exact source symbols:** `observability.ts#observabilityToolEntries`, `observe.ts#observeToolEntries`, `observability.ts#getReplantAdvice`, `engine/observe.ts#buildObservation`.

**Residual:** V28-02 (Medium) — same-stand agents can receive different what-if verdicts when a caller planting day is supplied. No core-loop blocker; orientation itself is functional.
