# Work windows

Smoke, lightning and trafficability gating for spray, harvest and outdoor work. Result: **functional (source-verified)**; no defect found beyond unvalidated inputs noted below.

Docs: [[weather#Work windows]], [[scheduler#Work scheduling#Scheduling loop]].

## Sources

- `src/farmbench/engine/work-windows.ts#workWindowForDay` (94-121): derives smoke and lightning flags from the isolated `weather.ops` stream, keyed by year/day coordinate. Smoke is a 0..100 rounded index, lightning uses `LIGHTNING_BASE_PROBABILITY` (0.06) doubled on days 120-260 and 0.4× otherwise, and a lightning day adds `restartDelayHours: 2`.
- `#advanceWorkWindowNight` (148-186): caches the **upcoming** day (day+1, rolling year at 365) because `runTick` has already advanced the clock when systems run. An active `wildfire_smoke` event ratchets the cached index to at least the previous day's value. Absent seam = neutral reads.
- `#assessWorkWindow` (189-297): combines smoke status (open < 35, marginal 35-54, closed >= `SMOKE_RESTRICT_INDEX` = 55), lightning and trafficability into spray/harvest/outdoor verdicts with canonical codes `LIGHTNING_WINDOW`, `TRAFFICABILITY`, `SMOKE_RESTRICTED` or `OK`, and an enabling tool (`install_tile` for trafficability else `manage_work_windows`).
- `#workWindowGate` / `#workWindowGateForOrder` (304-354): the structured refusal used by work-order owners, returning code, enabling tool, cached day and restart delay.
- Tool: `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` (18-66), `manage_work_windows` with `enable`/`read`; `read` resolves an optional `fieldId` and reports `field.trafficable` (default true) plus alert ids. Unknown action → `VALIDATION_ERROR`.
- The seam is auto-enabled by the weather system (`src/farmbench/engine/weather.ts:1312`) with the run seed, and manually by the tool.

## Assessment

- The three-way verdict is deterministic and the codes are canonical; spray uses `sprayTrafficable` while harvest/outdoor use `trafficable`, and the registry passes the field's trafficability for all three, which is consistent.
- Harvest is assessed separately from spray (251-257), matching the doc.
- The smoke ratchet while a wildfire event is active cannot leak past the event: on the next night without the event the cached value resets to the fresh draw (173-178).
- `workWindowForDay` does not validate `yearIndex`/`day`. All production callers pass clock-derived values, and `advanceWorkWindowNight` computes a valid rollover; a direct public caller could pass day 0 and get a deterministic but meaningless flag. Low, not a finding.
- `workWindowGate` returns `code: 'OK'` for open windows; consumers must compare against `'OK'` rather than truthiness of the code. The tool reports verdicts rather than gating its own read, which is read-only and correct.
