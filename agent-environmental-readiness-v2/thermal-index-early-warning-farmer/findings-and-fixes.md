# Findings and fixes — thermal-index-early-warning farmer

Severity: Critical > High > Medium-High > Medium > Low.

## F-01 — High: heat THI warnings do not align with live heat loss

`stressIsDangerous(thi,'heat')` is computed in observation/tools (`observe-views.ts:1361`, `foundation.ts:387`) but `heatStressIndex` has **no tick caller**; live heat damage uses raw `tMaxC >= 32/35` bands (`livestock-ration.ts:799-804`, `livestock-husbandry.ts:391`). Seed-1 probe: 37 THI-danger days, only 3 with `tMaxC >= 32`, 34 false warnings. **Blocks:** responding to heat warnings cannot avoid losses. **Fix:** drive the tick heat penalty from `heatStressIndex`/`stressIsDangerous` or recalibrate `HEAT_DANGER_THI` to the shipped humidity distribution; add a warned-vs-ignored counterfactual test.

## F-02 — Medium-High: no proactive thermal alert with enabling tool

`environmentalReadinessAlerts` (`observe-alerts.ts:738`) has no thermal branch; indices appear only inside herd views (`observe-views.ts:1350-1362`, `foundation.ts:376-388`). **Fix:** add heat/cold danger alerts with `enablingTool: 'manage_livestock'` and an `action: 'shelter'` hint.

## F-03 — Medium: thermal notice codes unmapped

`COLD_STRESS_DANGER`, `THERMAL_SHELTERED` (`livestock-tick.ts:211, 221`) and `HUSBANDRY_DISCIPLINE` (`:571`) are absent from `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1407-1432`), so surfaced notices lack enabling tools. **Fix:** map them to `manage_livestock`/`get_herd_status`.

## F-04 — Medium: observation indices can diverge from tick weather

Observation uses `todayWeather` (`observe-views.ts:1346`), the tick uses `weatherForRunDay(seed, climate, …)` (`livestock-tick.ts:172, 180`); climate regimes add up to +2.5 °C (`weather.ts:815`), so a warned day and the realised loss can disagree. **Fix:** compute observation indices from the same regime-aware weather source.

## F-05 — Medium: no thermal driver or NAV consequence

No `thermal` lens (`lifecycle-drivers-environmental.ts:6-12`) or driver; herd NAV fixed at `herd.valueCents` (`scoring.ts:392-395`). **Fix:** add a `thermal_warning` careful/control driver, NAV delta and profit floor; price health/condition into NAV.

## F-06 — Low: cold notice fires without added penalty

`COLD_STRESS_DANGER` is emitted on `coldDanger` alone (`livestock-tick.ts:215-224`) even when `windChillC >= tMinC` and no added penalty applies (`:182`). **Fix:** gate the notice on the same condition as the penalty.

## Resolved since the prior audit

- Helpers had zero callers → live callers at `livestock-tick.ts:180-181`, `observe-views.ts:1350-1362`, `foundation.ts:376-388`, public barrels and `api-manifest.json`.
- Thresholds published → `HEAT_DANGER_THI = 80`, `COLD_DANGER_WINDCHILL_C = -12` (`livestock-depth.ts:243, 245`); seed-1 probe found 37 heat and 57 cold danger days with real humidity/wind (max wind 11.9 m/s).
- No index in observation/tools → `thi`, `windChillC`, both danger flags and thresholds in herd views and `get_herd_status`.
- Cold warning is consequential → wind-chill overlay adds health/mortality with shelter relief (`livestock-tick.ts:182-196`).
- Response tool exists and mutates state → `manage_livestock action=shelter` (`registry-livestock-followups.ts:792-848`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05 → F-06.
