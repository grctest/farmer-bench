# Stage 1 — Orientation

**Verdict: works.** Status exposes mode, inside/target humidity, controller fault, degree-hours, sticky count, beneficial releases, disease factor and the next suggested tool. **[source-verified]**

**Design intent.** `lat.md/crops.md#Greenhouse climate and IPM` expects the seam to be readable; `lat.md/tool-catalog.md` expects the exposed `manage_greenhouse` action.

**Current source trace.**
- `tools/registry/greenhouse.ts#manage_greenhouse` `status` (~186-234) returns per-field `coveredAcres`, `mode`, `setpointC`, `humidityPct`, `targetHumidityPct`, `degreeHours`, `stickyCount`, `beneficialReleases`, `fault`, `diseaseFactor` (`greenhouseDiseaseFactorForDay`) and a `nextTool` hint (`service` on fault, `beneficials` at sticky ≥ 20, else `climate`), plus `greenhouseAlerts` and `transplantAlerts`.
- `greenhouse.ts#greenhouseAlerts:535+` emits humidity (>78%), fault, pest (sticky ≥ 20) and overdue-scout alerts with enabling tools.
- `manage_greenhouse` is registered in `tools/registry.ts` and has a fallback schema key. **[committed-artifact]**

**Runtime probe.** `CLIMATE_ENERGY_CENTS = {vent:400, heat:2400, closed:800}`; mould threshold 78; sticky alert threshold 20. **[runtime-probed]**

**What works / gaps.** Full orientation with explicit next actions. Gap: `diseaseFactor` uses today's weather blend but omits the settlement-time heat term (`greenhouseSettlementDiseaseFactor`), understating heat-night risk. **[source-verified]**

**Fix (Low).** Publish `greenhouseSettlementDiseaseFactor` alongside the day factor in status (`tools/registry/greenhouse.ts:206-213`).
