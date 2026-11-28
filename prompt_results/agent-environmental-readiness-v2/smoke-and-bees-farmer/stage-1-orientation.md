# Stage 1 — Orientation (smoke and bees)

**Intent.** The agent must see smoke days, work-window flags and any forage restriction at the hives (`lat.md/weather.md#Work windows`, `lat.md/livestock.md#Apiary`).

**Source-verified [S].** Observation exposes work-window/smoke views with `enablingTool` hints (`work-windows.ts:122-193`); `bees.ts:919-921` derives the smoke index from `state.extendedSystems.workWindow.today.smokeIndex` or the `wildfire_smoke` event. `get_apiary_quality` is registered but omits smoke taint.

**Findings.**
- **Medium (F40-02) [S]** — `get_apiary_quality` (`foundation.ts:609-663`) omits `smokeTaintPct`, so the primary tool hides accumulated taint even though a taint alert exists (`bees.ts:776-783`). **Fix:** add the field.
- **Medium (F40-03) [S]** — food-safety honey view (`observe.ts:543-557`) reads stale field names, reporting default grade. **Fix:** read persisted `honey*`/`smokeTaintPct` fields.

**Resolved:** smoke/work-window observations are reachable before the agent acts — confirmed live.
