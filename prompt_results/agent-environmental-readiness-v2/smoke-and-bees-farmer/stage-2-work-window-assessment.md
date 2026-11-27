# Stage 2 — Work-window assessment (smoke and bees)

**Intent.** Do `workWindowForDay`, `assessWorkWindow` and `SMOKE_RESTRICT_INDEX` actually flag a day as restricted, and who consumes it?

**Source-verified chain.** `work-windows.ts#workWindowForDay:50` draws smoke on the isolated `weather.ops` stream (`uniform(..., 'weather.ops', ...)`) into a 0–100 index; `SMOKE_RESTRICT_INDEX=55` (`:14`), marginal at 35. `#assessWorkWindow:122` maps smoke ≥55 → `closed` with code `SMOKE_RESTRICTED` and `enablingTool 'manage_work_windows'` (`:129-153`); `#workWindowGate:183` returns the cached day and restart delay; `#workWindowAlerts:221` publishes the notice. `createClimateSystem` calls `enableWorkWindows` (`weather.ts:1081`) and `advanceWorkWindowNight:104` caches the upcoming day.

**Runtime probe (seed 1):** smokeIndex day 1=42, day 100=83, day 150=77, day 200=56, day 250=39, day 300=1, day 365=43 — multiple closed/marginal days per season. Smoke restriction is real and frequent.

**Verdict:** work-window flags are computed, cached, exposed and consumed by the apiary (stage 3); no dead link here.
