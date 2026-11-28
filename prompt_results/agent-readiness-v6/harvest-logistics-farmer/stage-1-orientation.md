# Stage 1 — Orientation (harvest-logistics farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Harvest readiness, real scheduler slots, cart/crew records, regional capacity and alerts are observable without assuming advisory records consume capacity.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_field_status` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_action_capacity` (`*`) | `scheduler.ts` | source-verified |
| `get_machinery_status` (`*`) | `machinery.ts#machineryToolEntries` | source-verified |
| `get_contractor_market` (`*`) | `machinery.ts#machineryToolEntries` | source-verified |
| `manage_harvest action=status` (M/A/E) | `harvest-logistics.ts#harvestLogisticsToolEntries` | source-verified |
| Dispatcher/schema gates | `registry.ts#TOOL_REGISTRY/*`; `tool-validation.ts#validateToolArgs`; `dispatcher.ts#invokeTool` | source-verified |

## Complete trace

- **Public tool/action & schema:** four `*` reads plus M/A/E status action, single-registered.
- **Registration & availability:** owners above; no phase lock for reads.
- **Handler:** read-only; `manage_harvest status` surfaces cart/crew/straw records.
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a for reads.
- **Persisted state/invariants:** logistics records persist; `assertHarvestLogisticsState` bounds them.
- **Observation/alert:** `harvestLogisticsAlerts` surfaces starvation and enabling tools.
- **Ledger/NAV settlement:** none.
- **Exact source symbols:** `harvest-logistics.ts#harvestLogisticsToolEntries`, `scheduler.ts`, `machinery.ts#machineryToolEntries`.

**No finding.**
