# Stage 6: Windows — compaction-trafficability-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`manage_work_windows action=read|enable` (`M/A/E`) and `get_field_microclimate` (`*`): `workWindowForDay`, `advanceWorkWindowNight`, `assessWorkWindow` into smoke/lightning/trafficability statuses for spray, harvest and outdoor work; default-enabled caching and next-day recovery; owner-only Night caller.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_work_windows` in `workWindowToolEntries` (`observe`, `M/A/E`) | source-verified |
| Provider schema / fallback / aliases | Closed keys `action`/`verb`, `fieldId`/`field_id` | source-verified |
| Dispatcher validation | Unknown action returns `VALIDATION_ERROR` | source-verified |
| Handler | `enable` calls `enableWorkWindows(state)`; `read` calls `assessWorkWindow(state, field?.trafficable ?? true)` and `workWindowAlerts` | source-verified |
| Engine mutation | `enableWorkWindows` caches one day from `workWindowForDay(seed, year, day)`; `advanceWorkWindowNight` caches the upcoming day | source-verified |
| Scheduler / Night caller | `advanceWorkWindowNight` is called by `runNightDomainPasses` in `labor-system.ts` (owner-only Night pass) | source-verified |
| Persisted state / invariants | `extendedSystems.workWindow.today` persists; `workWindowGate` is read by work-order owners | source-verified |
| Observation / alert | `workWindowAlerts` publishes smoke/lightning with `manage_work_windows` as enabling tool | source-verified |
| Ledger / NAV / scoring | Closed windows can pause work, indirectly changing cost/yield; no direct settlement line | source-verified |

## Positive path

An agent enables windows, reads spray/harvest/outdoor statuses for a field and recovers the next day after a lightning/smoke closure through the Night refresh.

## Negative / guard path

**M-59-3:** `manage_work_windows action=enable` calls `enableWorkWindows(state)` without the run seed, so the first cached day is derived from `'farmbench'` while subsequent Night refreshes use the real seed; a seeded run's day-1 flags can diverge from its own truth. `assessWorkWindow` receives the static `field.trafficable` flag, so its outdoor verdict shares H-59-1.

## Exact source citations

- src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries#manage_work_windows
- src/farmbench/engine/work-windows.ts#enableWorkWindows#workWindowForDay#advanceWorkWindowNight#assessWorkWindow#workWindowGate#workWindowAlerts
- src/farmbench/engine/labor-system.ts#runNightDomainPasses
- src/farmbench/engine/weather.ts
- src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-59-3 (Medium)** — enable path drops the run seed.
