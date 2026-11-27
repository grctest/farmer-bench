# Findings and fixes — stock-water-freezing farmer

Original source-verified audit of the current tree (no live model provider). Read-only Node probes confirmed freeze-day reachability, observation fields, the 447 tool registrations, generated schema keys and the reference-year profits.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Thirst/head losses are not priced into `herd.valueCents`; heater spend has no NAV reconciliation. | 7 |
| F-02 | High | No stock-water/freeze driver or heated-vs-control counterfactual; seed 1 still unprofitable. | 7 |
| F-03 | Medium-High | No forecast-driven freeze alert; warnings are reactive to persisted frozen share only. | 1, 6 |
| F-04 | Medium | `iceBreakingHoursPerDay` is dead; “heated” assumptions disagree across ration/rotation/tick. | 4, 5 |
| F-05 | Medium | `heaterEffective` ignores `waterOps.heatedTroughs`; reserve report is caller-supplied. | 1, 3, 4 |
| F-06 | Medium | `waterOpsAlerts` scans only 3 checks; no trend, escalation or structured payload. | 6 |
| F-07 | Low | Freeze curve is uncalibrated; full-freeze band unreachable on published seeds. | 2 |

## F-01 — High — head loss not priced into NAV

- **Evidence:** `src/farmbench/engine/scoring.ts:392-393` sums `herd.valueCents`; `livestock.ts`/`livestock-tick.ts` never rewrite it on mortality (`livestock-tick-helpers.ts:437-449`); `computeDetailedNav` head lines redistribute the same total (`zone-observability.ts:302-357`).
- **Why it blocks:** a herd losing half its head to thirst keeps the same NAV, so heater planning is pure cost in the score.
- **Fix:** scale `herd.valueCents` by `head/priorHead` in `updateLivestock`, add a monotone-value invariant and an avoided-loss NAV line.

## F-02 — High — no freeze counterfactual

- **Evidence:** `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no water lens; no water driver in `lifecycle-drivers.ts:48-70`; `docs/reference/scripted-year-baseline.json:14-45` seed 1 −470,673.
- **Why it blocks:** no published arm shows heaters/reserves beating frozen water.
- **Fix:** add `stock_water_freeze` lens and paired heaters-vs-control drivers with a NAV band.

## F-03 — Medium-High — reactive-only warnings

- **Evidence:** `water:freeze` alert (`observe-alerts.ts:921-930`) requires persisted `frozenFraction >= 0.5`; `waterOpsAlerts` reads only existing checks (`water-operations.ts:408-444`); `freezeRiskTonight` is irrigation winterisation (`observe.ts:975`).
- **Why it blocks:** the agent cannot plan reserves or heaters before the night's loss.
- **Fix:** add a forecast alert from `weatherForRunDay(seed, day+1).tMinC` and `waterFreezeFraction`.

## F-04 — Medium — dead ice-breaking / split heater semantics

- **Evidence:** `iceBreakingHoursPerDay` produced at `grazing.ts:498` with no callers; `winterRationForHousing` assumes confined == heated (`:469`) while tick uses explicit flags (`livestock-tick-helpers.ts:195-204`).
- **Fix:** one `effectiveWaterHeated(herd, housing, waterOps)` helper; post ice-breaking labour or delete the field.

## F-05 — Medium — observation/report mismatch

- **Evidence:** `heaterEffective` reads only `herd.waterQuality.heated` (`observe-views.ts:1384-1386`); `reserveQualityReport` callers pass their own `tMinC`/`heatedWater`.
- **Fix:** OR `waterOps.heatedTroughs` into `heaterEffective`; source reports from persisted `frozenFraction`.

## F-06 — Medium — narrow alert window

- **Evidence:** `waterOpsAlerts` uses `ops.troughChecks.slice(-3)` (`water-operations.ts:433`); `checkStockWater` keeps 24 (`water-operations.ts:275`); no `enablingTool`/`frozenFraction`/`projectedHeadLoss` in alert payloads.
- **Fix:** track bounded `frozenDays`, escalate severity, enrich payloads.

## F-07 — Low — uncalibrated freeze curve

- **Evidence:** hard-coded 0/−5/−15 °C breakpoints with provisional header (`livestock-reserves.ts:99-110`); probe min tMin −9.5…−11.3 °C so the full-freeze leg never fires.
- **Fix:** move to `calibrated-livestock.ts` with a `CALIBRATION_BANDS` entry.

## Resolved since the prior audit

- **Heater notice-only (old F-01):** tool now writes both `waterOps.heatedTroughs` and `herd.waterQuality.heated` (`tools/registry/water-operations.ts:73-101`); tick ORs them (`livestock-tick-helpers.ts:195-204`).
- **Heater argument hidden (old F-02):** `heated`, `hours`, `waterHeated` present in generated schemas.
- **`paddockWaterShare` dead / paddock heaters impossible (old F-04):** live callers at `grazing.ts:241`, `tools/registry/housing.ts:469,500`; `heat_paddock_water` writes `waterHeated:true`.
- Residual items are F-03…F-07 above.

## Recommended fix order

1. F-01 + F-02 — price head loss into NAV and publish the heater counterfactual.
2. F-03 — add the forecast freeze alert so planning can precede the loss.
3. F-04 + F-05 — unify heater semantics and align observation with settlement.
4. F-06 — enrich/escalate alerts.
5. F-07 — calibrate the freeze curve.
