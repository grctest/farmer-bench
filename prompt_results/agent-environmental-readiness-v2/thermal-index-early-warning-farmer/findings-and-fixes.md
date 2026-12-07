# Findings and fixes — thermal-index early-warning farmer

Severity-ranked with exact file/symbol fixes.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

## Medium

### M1 — Danger booleans carry no enabling tool and delivery is observation-only

- **Where:** `src/farmbench/engine/observe-views.ts` thermal block (`heatDanger`, `coldDanger`); `HerdObservation` in `src/farmbench/engine/observe.ts`; advisory tool group in `src/farmbench/tools/registry/foundation.ts`.
- **Problem:** The agent is told it is dangerous but not what to do; there is no alert object, no `enablingTool`, no countdown, and no advisory tool exposing the index. Delivery is observation-only.
- **Fix:** Replace the bare booleans with a structured warning: `{ code: 'HEAT_DANGER' | 'COLD_DANGER', severity, value, threshold, enablingTool: 'manage_livestock action:shelter' | 'action:water', daysAhead }`. Add it to `predationAlerts`-style alerts and expose a `manage_livestock action: 'thermal_status'` read so tool-only agents see it. Add a forecast-crossing flag using `forecastWeather` for tomorrow.

### M2 — Two heat-danger definitions; `stressIsDangerous(...,'heat')` is dead and disagrees

- **Where:** `src/farmbench/engine/livestock-depth.ts#stressIsDangerous` (fixed `HEAT_DANGER_THI = 80`) vs `#heatStressDanger` (humidity-derived threshold). No runtime caller passes `'heat'`.
- **Problem:** Public docs/constants advertise THI 80, but the live path uses a different, humidity-dependent threshold. An agent reasoning from `HEAT_DANGER_THI` will be wrong near the boundary, and the dead branch is misleading.
- **Fix:** Make `stressIsDangerous(index, 'heat')` delegate to the humidity-aware criterion (or delete the heat branch and document `heatStressDanger` as the single authority). Remove or re-document `HEAT_DANGER_THI`, and add a test that both agree at 50% and 90% RH.

## Low

### L1 — Cold danger checked only at Night and penalty capped small

- **Where:** `src/farmbench/engine/livestock-tick.ts` (wind-chill block, `Math.min(0.01, ...)`).
- **Problem:** Daytime wind-chill is ignored and the worst-case mortality addition is 1%, so the danger flag over-promises.
- **Fix:** Evaluate wind-chill on day phases too and raise the cap (or scale it with the wind-chill gap) so a severe event is materially dangerous; publish the cap.

### L2 — Wind-chill pairs daily tMin with daily mean wind

- **Where:** `src/farmbench/engine/livestock-tick.ts` (`coldStressIndex(tMinC, runWx.windMs ?? 0)`).
- **Problem:** Mixing the minimum temperature with a mean wind can misstate the coldest wind-chilled moment.
- **Fix:** Use a cold-hour wind estimate (or the minimum of hourly wind) when available; otherwise document the approximation.

### L3 — No farm-level thermal aggregation

- **Where:** herd observation only.
- **Problem:** An agent must poll every herd.
- **Fix:** Add a farm-level `thermalRisks: [{ herdId, kind, severity }]` summary to the observation or a status tool.
