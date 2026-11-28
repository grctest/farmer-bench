# Stage 1 — Orientation (grain dry-down and moisture farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Field and lot moisture, humidity, wet-holding clocks and safe-storage thresholds are distinguishable before harvest.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_field_status` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_storage_status` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_inventory` (`*`) | `observe.ts#observeToolEntries` | source-verified |
| `get_weather_forecast` (`*`) | `observe.ts#observeToolEntries` | source-verified |
| Safe-storage moisture | `drying.ts#safeStorageMoisture:91` | source-verified |
| Dispatcher/schema gates | `registry.ts#TOOL_REGISTRY/*`; `tool-validation.ts#validateToolArgs`; `dispatcher.ts#invokeTool` | source-verified |

## Complete trace

- **Public tool/action & schema:** four `phase:'*'` read tools, single-registered.
- **Registration & availability:** `observability.ts`/`observe.ts` entries; no phase lock.
- **Handler:** read-only; lot moisture/wet clocks come from `storage-logistics.ts`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a for reads.
- **Persisted state/invariants:** lot quantity/moisture persist; `assertStateInvariants` checks non-negative quantities.
- **Observation/alert:** `buildObservation` surfaces lot risk/equilibrium and enabling tools.
- **Ledger/NAV settlement:** none.
- **Exact source symbols:** `drying.ts#safeStorageMoisture`, `observability.ts#observabilityToolEntries`, `observe.ts#observeToolEntries`.

**No finding.**
