# 06 Windows

Public tools: `manage_work_windows action=read|enable` (`M/A/E`) and `get_field_microclimate` (`*`).

## Evidence matrix

| Gate | Public tool / action | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_work_windows` (observe, order 108, `M/A/E`) | one registration; schema declares `action`/`verb` (enable/read) + field filter | `registry/work-windows.ts` → `enableWorkWindows` / `assessWorkWindow` / `workWindowAlerts` | — | `extendedSystems.workWindow.today` | returns windows + alert ids | none | `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` | source-verified |
| Exposed | `get_field_microclimate` (observe, order 1.9, `*`, readOnly) | one registration | `observability.ts` returns `workWindow.spray` and `workWindow.outdoor` | — | read-only | local weather + window codes | none | `observability.ts#getFieldMicroclimate` | source-verified |
| Reachable | default-enabled caching | `createClimateSystem` calls `enableWorkWindows(next, seed)` on first tick when the seam is absent (unless `options.workWindows === false`) | climate system runs before scheduler | — | seam present by default | `manage_work_windows action=enable` is idempotent | — | `src/farmbench/engine/weather.ts#createClimateSystem` | source-verified |
| Executed | daily flag generation | `workWindowForDay(seed, yearIndex, day)` derives smoke (0..100) and lightning (6% base, ×2 in days 120–260, else ×0.4) on `weather.ops` | `advanceWorkWindowNight` caches the upcoming day | `runNightDomainPasses` in `labor-system.ts` (owner-only night pass too) | persisted `workWindow.today`; invariants `assertAdvancedSystemsState` range-check smoke 0..100, booleans, restart hours | `workWindowAlerts` smoke ≥55 / lightning | none | `src/farmbench/engine/work-windows.ts#workWindowForDay` | source-verified |
| Effective | assessment | `assessWorkWindow` merges cached flags + active wildfire smoke (index 80) + field trafficability → `spray`, `harvest`, `outdoor` assessments | — | — | — | codes `LIGHTNING_WINDOW`, `TRAFFICABILITY`, `SMOKE_RESTRICTED`, `OK`; `enablingTool` = `install_tile` or `manage_work_windows` | — | `src/farmbench/engine/work-windows.ts#assessWorkWindow` | source-verified |
| Effective | gate callers | `workWindowGate` / `workWindowGateForOrder`; `workWindowBlock` in field-work + hire-contractor | spray/harvest tool booking; scheduler dispatch; night-work gate | scheduler `workWindowGateForDispatch` | — | `WORK_WINDOW_CLOSED` | — | `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | source-verified |
| Observable & recoverable | alerts | `workWindowAlerts` returns `workwindow:smoke` / `workwindow:lightning` with enabling tool | `manage_work_windows action=read` returns alert ids; observation surfaces them | — | — | `get_observation` / `manage_work_windows` | — | `src/farmbench/engine/work-windows.ts#workWindowAlerts` | source-verified |
| Settled & durable | next-day recovery | `advanceWorkWindowNight` computes the next day (`day+1`, wrapping to year+1/day 1) and merges event smoke with the previous smoke | Night pass | — | seam persists | — | — | `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` | source-verified |
| Repeatable | second day | flags re-derived from seed each day; no state drift | — | — | — | — | — | — | source-verified |

## Trace

- Seam lifecycle: `createClimateSystem` enables the work-window seam on first run. `enableWorkWindows` derives today's flags for the current day and is a no-op if the seam already exists.
- Night: `runNightDomainPasses` calls `advanceWorkWindowNight(next, clock, seed, {activeEvents, completedTick})` which caches the **upcoming** day's flags (day+1, wrapping at 365) and escalates smoke if a wildfire smoke event is active. This runs for owner-only farms too.
- Assessment: smoke ≥55 closes, 35–54 is marginal; lightning closes spray and marks `restartDelayHours=2`; trafficability closes spray and outdoor (and harvest) with `TRAFFICABILITY`; enabling tool is `install_tile` for trafficability (a useful pointer) or `manage_work_windows` otherwise.
- Gates: `workWindowBlock` (spray and harvest tool booking, and contractor hire) converts a closed verdict to `PRECONDITION_FAILED` with `code: WORK_WINDOW_CLOSED`; the scheduler re-checks on dispatch (`workWindowGateForDispatch`) and resumes on next tick once the flag clears; the night work gate lives in `createLaborSystem`.
- Learning loop: `manage_work_windows action=read` returns day, fieldId, windows and alert ids.

## Defects observed

- **CT-06 (Low).** `get_field_microclimate` returns only `spray` and `outdoor` windows despite its description mentioning smoke/lightning; the `harvest` assessment is computed but not returned. An agent that only calls the microclimate read must call `manage_work_windows action=read` to see the harvest window.
- **CT-14 (Low).** `manage_work_windows action=enable` has nothing to enable on a default run (the climate system already enabled the seam). There is no `disable` action and no way for the agent to see whether the seam is default-enabled (the read does not state `enabled`).

## Status

- Evidence class: `source-verified`.
- Outcome: **functional** — default-enabled, cached nightly, gated at booking and dispatch, observable and recoverable; two cosmetic read gaps.
