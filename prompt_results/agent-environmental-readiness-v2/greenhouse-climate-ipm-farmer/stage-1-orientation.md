# Stage 1 — Orientation

**Verdict: Works.** Status exposes mode, inside/target humidity, controller fault, degree-hours, sticky count, beneficial releases, disease factor and the next suggested tool.

**Design intent.** `lat.md/crops.md#Greenhouse climate and IPM` expects the seam to be readable; `lat.md/tool-catalog.md` expects the exposed `manage_greenhouse` action.

**Source-verified trace (S).**
- `tools/registry/greenhouse.ts#manage_greenhouse` `status` (`:186-234`) returns per-field `coveredAcres`, `mode`, `setpointC`, `humidityPct`, `targetHumidityPct`, `degreeHours`, `stickyCount`, `beneficialReleases`, `fault`, `diseaseFactor` (`greenhouseDiseaseFactorForDay`), and a `nextTool` hint (`service` on active fault, `beneficials` at sticky ≥ 20, else `climate`), plus `greenhouseAlerts` and `transplantAlerts`.
- `greenhouse.ts#greenhouseAlerts:535-593` emits humidity (>78%), fault, pest (sticky ≥ 20) and overdue-scout (≥7 days) alerts with enabling tools.
- `engine/observe.ts`/`observe-views.ts` expose protected-structure and greenhouse state; `manage_greenhouse` is registered in `registry.ts:129`; fallback schema key `manage_greenhouse` exists in `tools/input-schema-fallbacks.json`.

**Runtime probe (R).** `CLIMATE_ENERGY_CENTS = {vent:400, heat:2400, closed:800}`; `MOLD_HUMIDITY_THRESHOLD = 78`; `STICKY_PEST_ALERT_THRESHOLD = 20`.

**What works / gaps.** Full orientation with explicit next actions. Gap: `diseaseFactor` in status uses today's weather blend but not the settlement-time heat term (`greenhouseSettlementDiseaseFactor`), so the displayed factor understates heat-night risk.

**Fix.** Report `greenhouseSettlementDiseaseFactor` in `manage_greenhouse status` alongside the day factor (Low: `tools/registry/greenhouse.ts:206-213`).
