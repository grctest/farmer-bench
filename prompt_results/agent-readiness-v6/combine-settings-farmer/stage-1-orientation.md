# Stage 1 — Orientation (combine-settings farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Crop maturity, trafficability, machine condition/delivery, settings/header state, operator qualification and work-window readiness are observable before booking.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_field_status` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_machinery_status` (`*`) | `machinery.ts#machineryToolEntries` | source-verified |
| `get_action_capacity` (`*`) | `scheduler.ts#availableToolsForState` area | source-verified |
| `get_work_orders` (`*`) | `observe.ts#observeToolEntries` | source-verified |
| Dispatcher/schema gates | `registry.ts#TOOL_REGISTRY/*`; `tool-validation.ts#validateToolArgs`; `dispatcher.ts#invokeTool` | source-verified |

## Complete trace

- **Public tool/action & schema:** four `phase:'*'` read tools, single-registered.
- **Registration & availability:** owners above; no phase lock.
- **Handler:** read-only; machine settings/header read from state.
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a for reads.
- **Persisted state/invariants:** work orders/machine state persist.
- **Observation/alert:** `buildObservation` surfaces readiness and enabling tools.
- **Ledger/NAV settlement:** none.
- **Exact source symbols:** `machinery.ts#machineryToolEntries`, `observe.ts#observeToolEntries`, `scheduler.ts`.

**No finding.**
