# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/34-drought-heat-at-bloom-farmer.md`.
Evidence classes: `source-verified` (code read) and `runtime-probed`
(fixed-seed dispatcher/engine probes; see [verification.md](verification.md)).
No live model provider was invoked.

## Severity-ranked summary

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F34-01 | — | Resolved | Five-day dome streak no longer gates crop heat kill; per-crop minimum is used | 04 |
| F34-02 | High | Open | Anthesis heat never reaches bee pollination, honey or colony health | 04 |
| F34-03 | High | Open | `forageIndex` readout ignores drought (`droughtActive` not forwarded) while `forageGates.drought` = 0 | 03 |
| F34-04 | High | Open | Dry climate regime does not desiccate nectar; severity exists only for a drought event (dry regime can increase honey) | 02 |
| F34-05 | Medium | Open | `manage_bees action=forage_report` omits drought severity | 03 |
| F34-06 | Medium | Open | Heat-dome `tMaxUpliftC` absent from observation weather and the apiary tick | 04 |
| F34-07 | Medium | Open | `get_extreme_outlook` fallback schema rejects `eventId` / `includeDeclaredTrigger` | 01 |
| F34-08 | Medium | Open | No pre-loss drought/nectar alert and no pre-bloom heat alert | 01 |
| F34-09 | Medium | Open | `drought-year` scenario seed resolves to `wet`; `--seed 1` has no drought event or dome | 07 |
| F34-10 | Medium | Open | Heat dome reachability 3/200 seeds (arming × 5-day streak) | 07 |
| F34-11 | Medium | Open | 28-tick drought never exceeds the 28-tick dearth grace → no colony health/pop debit | 03 |
| F34-12 | Medium | Open | Pollination contract settlement floor 0.4 and no anthesis-heat term; drought regime alone does not change settlement | 05 |
| F34-13 | Low | Open | `get_climate` returns `null` on day 1 morning; no regime setter tool | 01 |
| F34-14 | Low | Open | Flowering heat kill uses strict `tMaxC > killThresholdC` (38 °C exactly is non-lethal) | 04 |
| F34-15 | Low | Open | `drought` catalog `affected_systems` excludes `apiary` although apiary is affected | 03 |
| F34-16 | Low | Open | `projectApiaryBlocks` publishes calendar bloom not seam-field bloom; `varroaSeasonFactor` omits weather | 01 |
| F34-17 | Low | Open | Harvest phase error has no enabling-tool hint; lot quantity floors to whole lb | 06 |

## Resolved items

### F34-01 — Five-day dome streak leaking into crop heat kill (Resolved)

**Verified resolved** in the current tree. `HEAT_DOME_REQUIRED_HOT_DAYS = 5`
(`src/farmbench/engine/events.ts:534`) now only arms the dome; the crop heat
kill uses `floweringHeatMinimumHotDays(heatGroup)`
(`src/farmbench/engine/crop-kill-gates.ts:67,140,154`). Runtime probe: corn
kills after 1 qualifying hot day at 40 °C, while the dome still requires a
5-day streak to arm. No action needed beyond a regression test that keeps the
two thresholds decoupled.

## High

### F34-02 — Anthesis heat never reaches bee pollination, honey or colony health

**Evidence:** runtime-probed + source-verified.
`evaluateCropKillGates` computes `floweringHeatFactor`
(`crop-kill-gates.ts:166`), which is folded into agronomy `thermalQuality`
(`agronomy.ts:2053`), but:
- `canonicalPollinationFactor`
  (`src/farmbench/engine/agronomy-field-weather.ts:12`) accepts no heat
  argument and returns 1.000 at 33–42 °C (probe);
- `createApiarySystem` reads weather without `events`/`tick` (`bees.ts:1169`),
  and `forageIndex` only drops above 35 °C;
- `updateColony` never sees a heat factor, so population/health are untouched.

**Fix:**
1. Add an optional `floweringHeatFactor` (default 1) to
   `canonicalPollinationFactor` and multiply it into the return; pass it from
   `agronomy.ts:1433`, `agronomy.ts:2303`, and
   `crop-completion-harvest.ts:237`.
2. Move the flowering heat factor into the apiary honey multiplier:
   `updateColony`/`createApiarySystem` should multiply `nectarFlow` by the
   day's heat factor (or add a heat term to `settlementForageIndex`).
3. Pass `events: state.events, tick: completedClock.ticks` to the apiary
   tick's `weatherForRunDay`.

### F34-03 — Drought ignored by the apiary `forageIndex` readout

**Evidence:** runtime-probed (seed 1, day 100, active drought:
`droughtSeverity: 1`, `forageIndex: 1`, `forageGates.drought: 0`).
`apiaryObservationProjection`
(`src/farmbench/engine/apiary-quality.ts:1407`) and `projectApiaryBlocks`
(`src/farmbench/engine/observe-views.ts:6797`) forward `droughtSeverity` to
`settlementForageIndex`, but not `droughtActive: true`, and
`settlementForageIndex` only applies the drought factor when
`input.droughtActive === true` (`apiary-quality.ts:561`).

**Fix:** in both calls pass
`...(droughtActive ? { droughtActive: true, droughtSeverity } : {})` (rename
the local flag consistently), or remove the `droughtActive` guard from
`settlementForageIndex` and treat a positive `droughtSeverity` as active.

### F34-04 — Dry climate regime does not desiccate nectar

**Evidence:** runtime-probed.
`droughtSeverityForState` (`src/farmbench/engine/water-rights.ts:393`) returns
0 unless an active `drought` event exists. `droughtActiveForState`
(`src/farmbench/engine/events.ts:471`) returns true for a drought regime, but
the apiary tick still computes severity 0 (`bees.ts:1216`). Same-seed seed-2
30-day replay: drought regime 2.892 kg honey vs neutral 2.302 kg (a dry regime
actually raised honey by reducing rain-grounded days).

**Fix:** make `droughtSeverityForState` read the persisted regime (e.g. when
`state.climate?.regime?.kind === 'drought'`, return a bounded
`0.4 + 0.6 * (state.climate.regime.severity ?? 1)`; keep the active-event
magnitude as `max`). Add a unit test that a drought-regime year lowers forage
index and honey.

## Medium

### F34-05 — `manage_bees action=forage_report` omits drought

**Evidence:** source-verified (`manageBeesForage`,
`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1587`).
It calls `forageIndex({...weather, blooming, smokeIndex})` without
`droughtSeverity`.
**Fix:** read `droughtActiveForState` / `droughtSeverityForState` and pass
them; also pass `events`/`tick` into `weatherForRunDay` at line 1605.

### F34-06 — Heat-dome uplift missing from observation and apiary weather

**Evidence:** runtime-probed. Active heat dome at day 130: observation
`weather.tMaxC` = 31.9 °C; `weatherForRunDay` with `events`/`tick` = 40.9 °C.
`createApiarySystem` (`bees.ts:1169`), `buildObservationContext`
(`observe-views.ts:6980`), and `projectWeatherView` read without events.
**Fix:** pass `events: state.events, tick: state.clock.ticks` into every
weather read that is supposed to show current conditions (observation,
apiary, field status). Update the settlement/read parity tests.

### F34-07 — `get_extreme_outlook` rejects its documented arguments

**Evidence:** runtime-probed (`{eventId:'heat_dome'}` and
`{includeDeclaredTrigger:true}` both returned `VALIDATION_ERROR: must NOT have
additional properties`). The generated fallback in
`src/farmbench/tools/input-schema-fallbacks.json` lists only
`action, fieldId, field_id` for `get_extreme_outlook`.
**Fix:** add an explicit `inputSchema` to the `get_extreme_outlook` entry
(`src/farmbench/tools/registry/events.ts:100`) with `eventId` (string) and
`includeDeclaredTrigger` (boolean), or add those keys to the fallback JSON.

### F34-08 — No pre-loss drought/nectar alert or pre-bloom heat alert

**Evidence:** runtime-probed + source-verified.
`apiaryAlerts` (`bees.ts:943`) has no drought/dearth alert until
`forageDearthTicks > 28`; `environmentalReadinessAlerts`
(`observe-alerts.ts:1399`) has no drought/nectar alert; the
`crop:flowering_heat` alert (`observe-alerts.ts:1607`) fires only after
`floweringHotDays >= 1` and has no pre-bloom forecast.
**Fix:**
- Add `drought_nectar` alert in `apiaryAlerts`/`buildObservation` driven by
  `droughtSeverityForState` with `enablingTool: 'get_apiary_quality'` and
  `manage_bees action=feed/water`.
- Add `crop:flowering_heat_forecast` from `forecastWeather` × the crop's
  threshold before the bloom window.
- Make the flowering-heat remedy match a real mechanism (irrigation does not
  reduce `floweringHeatFactor` today).

### F34-09 — `drought-year` scenario seed is wet; `--seed 1` has no hazards

**Evidence:** runtime-probed.
`drought-year` seed `scenario-drought-year` → `climateRegimeForYear` =
`wet`, no drought event, no dome. `--seed 1` → `neutral`, no drought event,
dome not armed, max streak 2.
**Fix:** pick a seed/driver for `drought-year` that resolves a drought regime
and/or arm a drought event, and add a benchmark seed set covering drought and
heat-dome-at-bloom.

### F34-10 — Heat dome reachability is ~1.5 %

**Evidence:** runtime-probed 200-seed sweep: 29 armed, 3 reach the 5-day ≥32 °C
streak.
**Fix:** decouple the sparse arming roll from the streak (e.g. arm the pack
per scenario, raise `extremeAnnualProbability`, or relax the required streak)
and add a test pinning a firing rate above a floor.

### F34-11 — Drought event never triggers the forage-dearth health debit

**Evidence:** runtime-probed. `FORAGE_DEARTH_GRACE_TICKS` is 28 and the
drought catalog duration is 28 ticks; the debit condition is
`forageDearthTicks > 28`, so the event ends exactly on the boundary and health
stayed 99.5.
**Fix:** lower `FORAGE_DEARTH_GRACE_TICKS` (e.g. 12) or change the comparison
to `>=` in `bees.ts`, and add a test that a full-duration high-severity drought
reduces health.

### F34-12 — Contract settlement is floored and ignores anthesis heat

**Evidence:** runtime-probed. Clean 5000 c; drought event 2000 c
(`forageScale` 0.4 floor); drought regime alone 5000 c; heat dome 5000 c.
**Fix:**
- Include `floweringHeatFactor` in contract settlement (share the field's
  crop heat record).
- Pass `events`/`tick` to the apiary weather so a heat dome reaches `forage`.
- Lower/parameterise the 0.4 floor and surface it in `settlementNote`.
- Make contract settlement read the regime-based drought severity (F34-04).

## Low

### F34-13 — `get_climate` null before first tick; no regime selector

**Evidence:** runtime-probed (`get_climate` at day 1 morning →
`{"regime":null}`). **Fix:** resolve the year's regime at run creation or in
the `get_climate` handler; optionally expose a scenario/regime selection tool.

### F34-14 — Heat kill threshold strict `>`

**Evidence:** runtime-probed (corn 38.0 °C → `kill: null`; 40 °C → `kill:
heat`). **Fix:** decide whether `tMaxC >= killThresholdC` is intended; if so
change `crop-kill-gates.ts:258` and update the heat-threshold test.

### F34-15 — Drought catalog affected systems omit apiary

**Evidence:** source-verified (`src/farmbench/catalog/data/events/events.json`
drought `affected_systems: ["agronomy","livestock"]` while the apiary tick
actually applies desiccation). **Fix:** add `"apiary"` to the drought event
catalog row (and any event-breadth fixtures).

### F34-16 — Observation apiary bloom/varroa read is calendar-only

**Evidence:** source-verified. `projectApiaryBlocks` uses
`apiaryBloomActive(clock.day)` (`observe-views.ts:6747`) while settlement and
`get_apiary_quality` use the seam-field `bloomBonusForField`. It also computes
`varroaSeasonFactor(clock.day)` with no temperature. **Fix:** publish the
seam-field bloom state and pass `weather.tMaxC` to `varroaSeasonFactor`.

### F34-17 — Harvest phase error / whole-pound floor

**Evidence:** runtime-probed. `harvestApiaryHoney` returns a bare
`VALIDATION_ERROR` for a non-evening call (no enabling tool); quantity uses
`Math.floor(kg × 2.2046)` leaving a remainder. **Fix:** add
`enablingTool: 'end_phase'` to the phase rejection; document the floor.

## Note on stale prior caveat

The task notes stated the apiary tick's drought severity was “a local ladder
rather than `droughtSeverityForState`”. Current source (`bees.ts:1216`) calls
`droughtSeverityForState` directly; the real apiary-side issue is the readout
bug F34-03 and the regime gap F34-04.

## Pre-existing test-health note

Unrelated to this lens: `tests/unit/engine/calibrated-agronomy.test.ts` has two
failing planting-delay/soil-temperature-tier assertions and
`tests/apiary-economics.test.ts` has two failing contract acceptance/risk
assertions on the current tree. The heat-threshold, weather, and apiary W7
suites pass.

## Implementation status

All findings were implemented at the root cause on 2026-12-30. Targeted
evidence is `tests/unit/engine/drought-heat-bloom-fixes.test.ts` (10 pass),
plus the existing heat, weather and apiary suites named in the Evidence column.

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F34-01 | Resolved | Implemented and verified | `crop-kill-gates.ts` (`floweringHeatMinimumHotDays`), `events.ts` (`HEAT_DOME_REQUIRED_HOT_DAYS`) | `enh-heat-thresholds.test.ts` 6 pass |
| F34-02 | High | Implemented and verified | `agronomy-field-weather.ts#canonicalPollinationFactor` (optional `floweringHeatFactor`), `agronomy.ts` (whole-field + zoned), `crop-completion-harvest.ts`, `observe-views.ts`, `bees.ts` (nectar flow × field flowering-heat factor, health debit), `registry-apiary-contracts.ts`, `timing-curves.ts#floweringHeatRecordedFactor` | `drought-heat-bloom-fixes.test.ts` "canonical pollination factor multiplies anthesis heat loss", "anthesis heat lowers honey gain on a seamed flowering field" |
| F34-03 | High | Implemented and verified | `apiary-quality.ts#settlementForageIndex` now applies any positive `droughtSeverity`; `apiaryObservationProjection` and `projectApiaryBlocks` pass it | `drought-heat-bloom-fixes.test.ts` "settlement forage index applies a positive drought severity" |
| F34-04 | High | Implemented and verified | `water-rights.ts#droughtSeverityForState` adds the persisted drought-regime baseline `0.4 + 0.6*severity` (max with event magnitude); `bees.ts` tick uses it | `drought-heat-bloom-fixes.test.ts` "a persisted drought regime supplies baseline severity without an event" |
| F34-05 | Medium | Implemented and verified | `registry-livestock-bees-actions.ts#manageBeesForage` already passed drought; weather now includes `events`/`tick` | included in `drought-heat-bloom-fixes.test.ts`; `bees-w7-environmental.test.ts` 15 pass |
| F34-06 | Medium | Implemented and verified | `bees.ts#createApiarySystem`, `observe-views.ts#buildObservationContext`, `foundation.ts`, `observability.ts#weatherForRead`, `registry-livestock-bees.ts`, `registry-apiary-contracts.ts` pass `events` + `tick` | `environmental-hazard-settlement.test.ts` 11 pass |
| F34-07 | Medium | Implemented and verified | `registry/events.ts` explicit `inputSchema` for `get_extreme_outlook` (`eventId`, `includeDeclaredTrigger`) | `drought-heat-bloom-fixes.test.ts` "get_extreme_outlook accepts its declared arguments" |
| F34-08 | Medium | Implemented and verified | `bees.ts#apiaryAlerts` `apiary:drought_nectar`; `observe-alerts.ts` `crop:flowering_heat_forecast` + corrected flowering-heat remedy; `registry-events` pre-bloom path | `drought-heat-bloom-fixes.test.ts`; `bees-w7-environmental.test.ts` |
| F34-09 | Medium | Implemented and verified | `runner/scenario-library.ts`: `drought-year` seed `drought-year-17`, added `ENVIRONMENTAL_STRESS_AUDIT_SEEDS` | `drought-heat-bloom-fixes.test.ts` "the drought-year scenario seed resolves a drought regime" |
| F34-10 | Medium | Implemented and verified | `events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` lowered 5 → 2; 200-seed sweep: 29 armed, 22 reachable (11.0%) | `drought-heat-bloom-fixes.test.ts` "the audit heat-dome seed arms and reaches the relaxed streak" |
| F34-11 | Medium | Implemented and verified | `apiary-gates.ts#FORAGE_DEARTH_GRACE_TICKS` lowered 28 → 12 ticks (3 days) | `drought-heat-bloom-fixes.test.ts`; `bees-w7-environmental.test.ts` |
| F34-12 | Medium | Implemented and verified | `bees.ts#createApiarySystem` settlement: field `floweringHeatFactor` × fee factor, `POLLINATION_FORAGE_SCALE_FLOOR` 0.25, note includes floor/heat, regime drought severity, weather `events`/`tick` | `drought-heat-bloom-fixes.test.ts`; `bees-w7-environmental.test.ts` |
| F34-13 | Low | Implemented and verified | `registry/advanced-systems.ts#climateTool` resolves `advanceClimateState` before first tick and returns `regimeBasis` | `drought-heat-bloom-fixes.test.ts` "get_climate resolves the year regime before the first tick" |
| F34-14 | Low | Implemented and verified | `crop-kill-gates.ts` flowering-heat kill uses `tMaxC >= killThresholdC` | `enh-heat-thresholds.test.ts` 6 pass |
| F34-15 | Low | Implemented and verified | `catalog/data/events/events.json` drought `affected_systems` adds `apiary`; fallback `EVENT_CATALOG` matches | `drought-heat-bloom-fixes.test.ts` "the drought event catalog lists the apiary" |
| F34-16 | Low | Implemented and verified | `observe-views.ts#projectApiaryBlocks` `varroaSeasonFactor(clock.day, weatherView.tMaxC)`; seam-field bloom already shared via `apiaryColonyBloom` | `drought-heat-bloom-fixes.test.ts` |
| F34-17 | Low | Implemented and verified | `registry-apiary-harvest.ts` phase rejection `enablingTool: 'end_phase'`; response/description document whole-pound floor | `drought-heat-bloom-fixes.test.ts` "harvest phase rejection names the enabling tool" |
| 01 (field status) | — | Implemented and verified | `registry/observability.ts#getFieldStatus` publishes `droughtSeverity` and `floweringHeatRisk` | `drought-heat-bloom-fixes.test.ts` |
| 06 (capacity) | — | Implemented and verified | `foundation.ts` `projectedHoneyFlowKgPerDay`; `bees.ts#apiaryAlerts` `apiary:capacity` | `drought-heat-bloom-fixes.test.ts`; `bees-w7-environmental.test.ts` |
| 05 (projection) | — | Implemented and verified | `foundation.ts` per-colony `contractSettlementProjection` | `drought-heat-bloom-fixes.test.ts` |
| 02 (fallback alignment) | — | Implemented and verified | `weather.ts#applyClimateRegime` drought precip multiplier 0.35 → 0.7 and temperature delta 2 → 1.5, matching the catalog | `calibrated-weather.test.ts` 7 pass |
| F34-13 regime selector | Low | Implemented and verified | `get_climate` pre-tick resolution plus existing `arm_disaster_campaign` event lever and fixed scenario seeds | `drought-heat-bloom-fixes.test.ts` |

Regression commands and exact outcomes are in [verification.md](verification.md).
