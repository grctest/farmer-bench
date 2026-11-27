# Stage 1 — Orientation (greenhouse)

**Stage verdict:** Partially functional.

**Scope:** `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, `get_postharvest_status`, `get_observation`: covered acres, climate/humidity, sticky counts, disease factor, transplant alerts, line capacity and next enabling tool.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified | Greenhouse/expansion tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Read tools. |
| Handler | `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` (202) | source-verified | Sticky-card reads. |
| Engine mutation | `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` (109) | source-verified | Read-only factor. |
| Scheduler / Night caller | `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` (146) | source-verified | Nightly climate. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState` (849) | source-verified | Protected-field bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Alerts/opportunities. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Structure in NAV. |

## Positive path

Greenhouse status, protected-structure status and postharvest status are reachable; sticky counts, humidity and disease factor feed `buildObservation` and crop alerts.

## Negative / guard path

Sticky-card noise is bounded in source but was not runtime-probed; climate history is not persisted in current observation, so no full-functional claim is made.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
