# Findings and fixes — humidity–leaf-wetness–disease farmer (v2)

Original re-derivation from current `src/**`; no old findings copied. Seed-1 pure-function probes via `node` confirmed non-neutral RH and monotonic wetness/pressure response. Full dispatcher probes were blocked by injected `EIO` on `bun` reads of `src/**`; no live model provider was used. Profit rests on `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| HD-01 | Medium-High | Greenhouse humidity drifts by mode only, ignores outside RH, and `targetHumidityPct` is an unused schema key. | 6 |
| HD-02 | Medium | No humid-vs-dry disease scenario/counterfactual; seed 1 remains unprofitable. | 7 |
| HD-03 | Medium | Advisory pressure helpers and scout pressure still use `1 - quality`; `sprayedRecently` is product-agnostic. | 5 |
| HD-04 | Medium-Low | Realized infection pressure tops out near 0.2 at realistic GDD, so the harvest haircut is small. | 4,7 |
| HD-05 | Low | Neutral-RH constant duplicated in `pests.ts`; wetness is same-day only with no multi-day memory. | 2,3 |

**Counts:** Critical 0 · High 0 · Medium-High 1 · Medium 2 · Medium-Low 1 · Low 1.

---

## HD-01 — Medium-High — greenhouse humidity not weather-coupled or controllable

- **Evidence:** `src/farmbench/engine/greenhouse-climate.ts:165-168` computes `humidity = clamp(40,98, climate.humidityPct + (mode === 'vent' ? -6 : +5))`; outside RH is never read. `setGreenhouseClimate` (`:87-106`) takes `(state, fieldId, mode, setpointC)` only, while `targetHumidityPct` appears merely in `input-schema-fallbacks.ts:99,578`. `greenhouseDiseaseFactor` (`:109-121`) itself is live (`agronomy.ts:915-918`).
- **Why it blocks:** a humid rainy spell and a dry one are indistinguishable under cover; the agent cannot set a humidity target to manage covered-crop disease.
- **Fix:** add an outside-RH infiltration term to `advanceGreenhouseNight` and a `targetHumidityPct` parameter to `setGreenhouseClimate` plus handler; add a two-house divergence test.

## HD-02 — Medium — no disease counterfactual; seed 1 unprofitable

- **Evidence:** no humidity/disease id in `src/farmbench/runner/lifecycle-drivers.ts` or `scenario-library.ts`; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no disease arm; reference seed-1 profit −470,673 cents.
- **Why it blocks:** no published evidence wetness-aware play beats neglect on a fixed seed.
- **Fix:** add a `disease_wetness_response` driver with humid/untreated vs dry/fungicide arms and a `NAV(aware) > NAV(neglect)` assertion.

## HD-03 — Medium — advisory pressure and treatment matching

- **Evidence:** `src/farmbench/engine/scouting.ts#scoutingObservation` (`:169-200`) derives pressure from `1 - quality`; `pestTreatmentDecision`/`pestDegreeDayPressure`/`pestDailyGrowth` remain advisory helpers (`precision-agronomy.md:35` confirms no production callers); `crop-zones.ts#sprayedRecently` (`:1364-1377`) treats any completed spray as fungicide.
- **Why it blocks:** paid scouting/advisories do not report the weather-driven signal settlement uses, and an insecticide can wrongly suppress disease pressure.
- **Fix:** feed persisted `stand.infectionPressure` into advisories/scouting; match spray product/mode to the disease profile in `sprayedRecently`; retire dead pressure helpers.

## HD-04 — Medium-Low — modest realized pressure/magnitude

- **Evidence:** seed-1 probe for `gray_leaf_spot` at `degreeDays=400`, wetness 10 h, inoculum 0.3 gave pressure 0.200; `diseaseSeverityYieldFactor` with the profile's `maxYieldLossPct` therefore implies only a few percent harvest haircut. The larger effect is `fieldPestQuality`'s `1 + 0.5 × pressure` divisor (`agronomy.ts:915-918`).
- **Why it blocks:** the persona's edge may not move lot grade/NAV enough to be distinguishable from noise.
- **Fix:** recalibrate `PEST_PROFILES` degree-day thresholds/max loss so a wet season produces a 5–15% band and publish it.

## HD-05 — Low — duplicated constant and no multi-day wetness memory

- **Evidence:** `pests.ts:250` uses `input.humidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT` (import present) — keep this single-sourced; `crop-zones.ts#cropWeatherStress` (`:1316-1325`) recomputes wetness from same-day weather with no trailing accumulator. RH calibration is explicitly provisional (`weather.ts:406-412`).
- **Why it blocks:** no maintenance hazard today, but consecutive humid nights don't compound and the doc caveat should be explicit.
- **Fix:** add a bounded trailing wetness accumulator on the field seam (neutral default 0) if agronomic fidelity is desired; document the provisional RH band.

---

## Resolved since the prior audit (verified in current source)

- `leafWetnessHours` and `diseaseInfectionPressure` are now live via `crop-zones.ts#cropWeatherStress` (`:1316-1350`) — previously dead helpers.
- Real RH is passed at the wetness boundary (`crop-zones.ts:1323-1324`); seed-1 RH is non-neutral (46.6–86.8%, 2 neutral days).
- Infection pressure reaches `fieldPestQuality` (`agronomy.ts:915-918`) and harvest `diseaseSeverityYieldFactor` for corn/soybean (`crop-completion.ts:1034-1052`).
- Fungicide reduces pressure to 0.3× and `sprayedRecently` uses a real 21-day window (`crop-zones.ts:1336-1377`).
- `greenhouseDiseaseFactor` is live and settles quality loss (`agronomy.ts:915-918`); [[lat.md/crops#Crops and soil#Greenhouse climate and IPM]] is no longer stale on settlement.
- Wetness/pressure are observable (`observe.ts:170-171`, `observe-views.ts:1280-1285`, `get_field_status`) with a disease alert naming an enabling tool (`observe-alerts.ts:859-865`).
- Reference seeds 2–3 are profitable (prior audit had all three ~−$50k).

## Recommended fix order

1. **HD-01** — couple greenhouse humidity to weather and add a controllable target.
2. **HD-03** — align advisories/scouting with the live pressure and make treatment product-specific.
3. **HD-04** — calibrate the disease loss band so the edge is material.
4. **HD-02, HD-05** — publish the humid-vs-dry counterfactual and clean the constant/wetness memory; re-probe with a seed-1 dispatcher run when `EIO` clears.
