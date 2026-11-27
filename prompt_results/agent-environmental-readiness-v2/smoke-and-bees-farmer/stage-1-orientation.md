# Stage 1 — Orientation (smoke and bees)

**Intent.** See smoke days, work-window flags and any forage restriction at the hives (`lat.md/weather.md#Work windows`).

**Source-verified.** `get_apiary_quality` (`foundation.ts#apiaryQuality:563`) reports colony health, honeyKg, placement and forage-dearth ticks; `ApiaryObservation` (`observe.ts:948`) adds `smokeTaintPct`, `sitingHazardFactor`, `forageIndex`. `buildObservation` (`observe.ts:2280`) publishes the weather slice with `smokeIndex`, `workWindow {spray,harvest,outdoor}` and `climate` (`:1905-1939`). `workWindowAlerts` (`work-windows.ts:221-255`) emits a high-severity `workwindow:smoke` alert at index ≥55; `apiaryAlerts` (`bees.ts:776-783`) warns when `smokeTaintPct >= SMOKE_TAINT_ONSET_INDEX`. `manage_work_windows action:read` is registered (`tools/registry/work-windows.ts:22`).

**Finding (Medium).** `apiaryQuality` omits `smokeTaintPct`; an agent that orients with `get_apiary_quality` alone sees no accumulated taint. **Fix:** add it to the quality row.

**Verdict:** smoke is visible in observation and alerts; no blocker.
