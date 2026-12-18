# Findings and fixes - stock water freezing (re-audit)

Severity-ranked, **source-verified** unless labelled otherwise. No runtime probe was run for this re-audit: no tests, no check chain, no 365-day season. Every statement below comes from reading `lat.md` docs and `src/`, with git metadata used only to identify the remediation inventory.

## Disposition of the previous audit

| Prior | Status | Current evidence |
|---|---|---|
| H1 Rotation temperature falls back to 10 C and frozen-water alerts are reactive | **Partially resolved** | Rotation: `housing.ts#paddockTMinC` (lines 71-85) now seeds from `state.configId` when no context seed exists, but still ends `?? 10`; `buildObservation(state)` without a seed still renders 10 C (`observe-views.ts` lines 2281, 1062). Alerts: unchanged - `waterOpsAlerts` (`water-operations.ts` lines 1092-1132) and the herd alert (`observe-alerts.ts` lines 1778-1786) are still post-hoc. |
| M1 Trough heaters are free to operate | **Still present** | `water-operations.ts#installTroughHeater` (lines 544-576) charges only 3,500 cents at install; no power, upkeep, wear or failure term. Carried as SW-7. |
| L1 Water-share threshold is not used by rotation | **Still present** | `grazing.ts#rotationGate` (lines 474-509) still takes a `waterHeated` boolean and blocks only at freeze >= 0.5; `paddockWaterShare` (lines 539-547) is not a gate input. Carried as SW-11. |
| L2 Freeze curve breakpoints are unpublished | **Partially resolved** | `lat.md/nutrient-herd-detail.md` now states the -5 C (75%) and -15 C (100%) plateaus; the 0.25 base at 0 C and the 0.25 -> 0.75 ramp are still engine-internal (`livestock-reserves.ts` lines 100-110). Carried as SW-12. |
| L3 Heated-trough cap is global and blind | **Still present** | `water-operations.ts` line 555 (`>= 16`), duplicated literal in `invariants-extra.ts` line 1342; no capacity in status or failure data. Carried as SW-13. |

## Resolved since the previous audit

- **None fully resolved.** The improvements that did land:
  - `reserveQualityReport` now folds the persisted water quality score and trough/flow sizing into the drinkable share (`livestock-reserves.ts` lines 295-377, working-tree change), and `drinkableWaterShare` is the extracted shared helper (`livestock-tick-helpers.ts` lines 171-203).
  - The rotation fallback no longer goes straight to 10 C when no context seed exists - it at least resolves weather for `state.configId` (`housing.ts` lines 75-84).
  - The -5 C / -15 C freeze plateaus are now documented (`lat.md/nutrient-herd-detail.md`, Reserves and mortality).
  - Observation alerts are now merged by id (`observe-views.ts#mergeAlertsById`, line ~5107, working-tree change), so duplicate trough-check ids cannot produce duplicate alerts.
  - Frost-arm records are now capped and pruned by ordinal (`water-operations.ts#retainedFrostArms`, `MAX_FROST_ARM_RECORDS` = 24).

## Open findings

### High

#### SW-1. Permanent freeze immunity is purchasable (thaw or caller `heated` flag) and dominates the trough heater

- Evidence (**source-verified**):
  - `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock`, thaw branch (lines 2291-2356): pays 1,800 cents (`WATER_THAW_CENTS_PER_HOUR` x `WATER_THAW_HOURS`, `livestock-constants.ts` lines 37-38) and persists `waterQuality.heated: true` with `frozenFraction: 0` (line ~2330). There is no freeze precondition - it works in July.
  - Same function, fill branch (lines ~2464-2505): `input['heated'] === true` persists `heated: true` at no extra cost (lines ~2482-2486). The test branch (lines 2150-2236) also persists the caller's `heated` value (lines 2180, 2200) - and overwrites it with `heated: false` when the argument is omitted, so the flag is caller-controlled in both directions.
  - `heated` is expressible in every provider schema: `ENV_READINESS_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts` line 812) -> `V3_HANDLER_ARG_KEYS` (line 1119) -> `COMMON_TOOL_ARG_KEYS` (line 1200).
  - Nothing ever clears it: `livestock-tick.ts#thermalReserveForHerd` (lines 308-316) spreads the existing `waterQuality` and rewrites only `frozenFraction`; the Night tick spreads it back onto the herd (`livestock-tick.ts` line 1780).
  - `waterFreezeFraction` returns 0 whenever `heated` (`livestock-reserves.ts` line 104), and both `stockWaterHeated` (`water-operations.ts` lines 179-184) and `effectiveWaterHeated` (`livestock-husbandry.ts` lines 720-726) trust the flag. The paid trough heater costs 3,500 cents (`TROUGH_HEATER_COST_CENTS`, `water-operations.ts` line 73) for the same permanent result.
- Impact: one 1,800-cent thaw (or a free fill flag) removes the entire freeze mechanic for the rest of the season. Heaters, reserve planning and rotation-off-frozen-paddock are dominated, so the winter-water decision the lens exists to test collapses to one cheap purchase.
- Fix: make thaw relief day-scoped - stamp `thawedDay` and count it as heated only for that day - and never persist `heated` from a caller flag. Derive effective heating from installed assets (herd heater record, water-ops `heatedTroughs`, the herd's own paddock heater). Clear `waterQuality.heated` when no installed asset backs it, and add an invariant that `heated === true` implies a persisted heater record.

#### SW-2. No proactive freeze alert - every freeze warning is after the loss

- Evidence (**source-verified**):
  - `water-operations.ts#waterOpsAlerts` (lines 1092-1132) reads only recorded `troughChecks` and due frost arms.
  - `observe-alerts.ts` lines 1778-1786 alert from `herd.waterQuality.frozenFraction`, which `livestock-tick.ts` line 314 stamps in the same Night tick that applies the freeze loss.
  - `environmentalReadinessAlerts` has forward-looking heat windows for layers and feedlots (lines 1724-1776) but no cold/freeze equivalent for stock water. (Those heat windows also call `forecastWeatherWithConfidence('farmbench', ...)` with a hardcoded seed at lines 1728-1733 and 1757-1761 - a seed-authority bug any new cold alert must not copy.)
- Impact: an agent that does not independently watch `get_weather_forecast` gets no warning before a hard freeze night; by the time the alert fires, intake, condition and mortality have already moved.
- Fix: in `environmentalReadinessAlerts` (or the Night pass), when the next day's forecast `tMinC < 0` and a herd's trough is unheated, emit an alert naming `manage_water_ops` and the `heater` action, with the forecast tMin and the projected frozen fraction in `data`. Use the run seed, not a literal. Keep the post-loss alert as well.

### Medium

#### SW-3. Heating authority is triplicated and inconsistent

- Evidence (**source-verified**):
  - `water-operations.ts#stockWaterHeated` (lines 179-184): herd flag OR **any** paddock's `waterHeated` OR `heatedTroughs` OR a same-day clear stamp.
  - `livestock-husbandry.ts#effectiveWaterHeated` (lines 717-727): herd flag OR **any** housing paddock OR `heatedTroughs`.
  - The live tick uses neither: `livestock-tick.ts` line 844 and `livestock-tick-helpers.ts` lines 231-232 compute `herd.waterQuality?.heated === true || heatedTroughs.includes(herd.id)` - paddock heating is ignored.
  - `livestock-husbandry.ts` line 498 calls `effectiveWaterHeated({ herd })` with no housing or water-ops; `field-work.ts` lines 1878-1881 passes water-ops but no housing.
  - `heat_paddock_water` (`housing.ts` lines 969-1025) charges 2,500 cents and sets `paddock.waterHeated`.
- Impact: a paid paddock heater opens the rotation gate and suppresses frozen-trough checks for **every** herd, yet does not raise the drinkable share in the herd intake path - so the herd still loses production and dies while the check says the water is fine.
- Fix: one function `effectiveWaterHeated({ herd, paddockId, waterOps })` scoped to the herd's own paddock, used by the tick, `waterAvailabilityForHerd`, `stockWaterHeated`, husbandry, field work and `herdDecisionProjection`. Delete the other expressions.

#### SW-4. Stock-water tools and status read raw `dailyWeather`, the tick reads regime-aware weather

- Evidence (**source-verified**):
  - `water-operations.ts#waterSystemStatus` lines 283-286: `dailyWeather(seed, day).tMinC`.
  - `water-operations.ts#checkStockWater` lines 588-590: same.
  - `registry-livestock.ts` water test lines 2183-2189: `dailyWeather(context?.seed ?? 'farmbench', day)`.
  - The herd tick uses `weatherForRunDay` with climate (`livestock.ts` lines 426-431); `applyClimateRegime` shifts tMinC by up to +/-2 C (cool -2, heat +2, drought/wet +0.5; `weather.ts` lines 1400-1430) plus heat-spike uplift.
- Impact: on a non-neutral regime day the trough check and `waterSystemStatus` can compute a different freeze fraction than the tick that actually applies intake loss - an agent can be told the trough is clear while the herd is freezing.
- Fix: resolve one `DailyWeather` through `weatherForStateRead`/`weatherForRunDay` (seed, climate, year, day) and pass it into `waterSystemStatus`, `checkStockWater`, the water test and frost eligibility. Never call `dailyWeather` directly from tool or status code.

#### SW-5. Reserve alerts and the herd nutrition projection run at a constant 10 C with generic needs

- Evidence (**source-verified**):
  - `observe-alerts.ts` `RESERVE_REPORT_INPUT` (lines 2857-2861) pins `tMinC: DEFAULT_ALERT_T_MIN_C` (= 10, `livestock-reserves.ts` line 749), `dailyFeedKg` 5 and `dailyWaterL` 30; it feeds `herdDecisionProjection` (lines 4156-4163), whose `nutrition.frozenWaterFraction` is therefore always `waterFreezeFraction(10, ...) = 0` - even at -20 C - and is not listed as advisory.
  - `reserveAlerts(state)` is called with no options (`observe-alerts.ts` line 3009), so its frozen-water branch (`livestock-reserves.ts` lines 840-848) can never fire, and its "under one day" alerts use 30 L / 5 kg per head for every species (lines 746-749, 800-808).
- Impact: the agent's nutrition tile reports zero frozen water during a hard freeze; a layer flock holding a full one-day reserve reads ~0.01 water-days and raises a permanent false "water under one day" alert; real species with higher needs are under-alarmed.
- Fix: pass the observation's resolved `tMinC` and per-species daily needs into `reserveAlerts` and `herdDecisionProjection`, or remove the duplicated projection and read the persisted `waterQuality` plus `get_herd_status`.

#### SW-6. Ice-breaking charges 600 cents with no mechanical effect, and can charge repeatedly in one day

- Evidence (**source-verified**):
  - `water-operations.ts#checkStockWater` (lines 579-652) pays `STOCK_WATER_ICE_BREAKING_CENTS` (600) whenever the round is not clear (lines 600-610), but the recorded `frozenFraction` and `clear` are unchanged by the payment, and `stockWaterClearDay` is stamped only when already clear (lines 639-643).
  - Repeated same-day calls append another record with the same id `TROUGH-<year>-<day>-<herd>` and charge again (line 636); `assertWaterOpsState` does not require unique trough-check ids (`invariants-extra.ts` lines 1361-1371).
- Impact: the agent is automatically charged for "ice-breaking" that does not thaw anything or clear the fill-blocking outage, possibly several times a day.
- Fix: either let a paid ice-breaking round reduce that day's frozen fraction (a real, priced intervention) or drop the charge; dedupe by record id and charge at most once per herd per day.

#### SW-7. Trough heaters have no operating cost, power dependency or failure

- Evidence (**source-verified**): `water-operations.ts#installTroughHeater` (lines 544-576) posts one 3,500-cent capital debit to `repairs`; no Night pass charges energy, `powerAvailable` (`power-system.ts`) is never consulted, and no wear or failed-heater state exists. Prior M1.
- Impact: the winter rescue is free after installation and keeps working through a grid outage or failed pump, so the power system and heater upkeep cannot shape the decision.
- Fix: gate heater effectiveness on `powerAvailable` (or charge a published daily kWh cost in the water-ops Night pass) and add a bounded wear/maintenance record with a repair action.

#### SW-8. `winterRationForHousing` treats confined housing as heated; the tick call omits `waterHeated`

- Evidence (**source-verified**): `grazing.ts` line 606 `const heated = input.waterHeated ?? input.housing === 'confined';`. The Night tick call (`livestock-tick.ts` lines 1358-1363) passes no `waterHeated`, and the bedding call (`livestock.ts` lines 438-443) does not either.
- Impact: a confined herd with no heater is reported at 0% frozen with 0 ice-breaking hours. The frozen/ice fields are only published by the winter-ration readout (`field-work.ts` lines 1882-1899); the tick itself consumes hay/silage only, which is why this is Medium rather than the High the cold-winter audit gave it.
- Fix: default `heated` to false (require the argument) and pass `effectiveWaterHeated` at every call site.

#### SW-9. Rotation temperature still falls back silently (`state.configId` as weather seed, then 10 C)

- Evidence (**source-verified**): `housing.ts#paddockTMinC` (lines 71-85). In AI-mode calls `runner/dispatcher.ts` line 1543 supplies the run seed, so the fallback is not normally reached; but `state.configId` is `'standard'` (`scenario.ts` line 769), not a weather seed, and `buildObservation(state)` without a seed (`runner/play.ts` line 176, `validity/performance.ts` line 176) still yields `tMinC` 10 in the paddock readout (`observe-views.ts` lines 2281, 1062).
- Impact: direct/scripted callers silently evaluate the rotation gate against another seed's weather or a balmy 10 C; the gate never reports that weather was unavailable.
- Fix: fail closed - if no seed or no resolvable weather, return a `WEATHER_UNAVAILABLE` code instead of a number, and never use `configId` as a weather seed.

#### SW-10. The published counterfactual lens for this prompt is a generic herd health/value proxy

- Evidence (**source-verified**): `lifecycle-drivers-environmental.ts` lines 936-942 register `herdLens('stock-water-freezing-farmer', 'herd health + value', HEALTHY, WEAK, ['watered', 'frozen'])`; `herdLens` (lines 561-575) only applies `herdTransform`; `HEALTHY`/`WEAK` (lines 762-771) patch `healthPct`, `valueCents`, `feedReserveValueCents`. `lensSpec` sets `proxy` only when asked (lines 236-256), and this lens does not ask. `runLensCounterfactual` runs one day by default (`scenario-library.ts` lines 896-916).
- Impact: the NAV delta is guaranteed by the value patch; it provides no evidence that freezing, heating or reserve planning pays, yet it is published under this prompt's name as a passing lens.
- Fix: mark the lens `proxy: true`, or replace the arms with a water-state transform (frozen unheated trough vs installed heater plus reserve) and a horizon long enough for intake and mortality to settle.

#### SW-21. Trough spaces and flow rate are caller-supplied and persisted with no asset backing

- Evidence (**source-verified**): in `registry-livestock.ts#waterLivestock` fill (lines ~2450-2505), `troughSpaces` and `flowLpm` are read straight from the request (`numberArg(input, 'troughSpaces', ...)`, `flowLpm`) and written onto `herd.waterQuality` (lines ~2487-2492); `sizeWater` (`livestock-ration.ts` lines 477-492) then decides adequacy from those same numbers. No cash cost, infrastructure asset or housing-guide trough capacity is consulted, and `housing.ts#troughSpacesPerHead` (`housing.ts` lines 162-177) is never read into the herd. The values then feed `drinkableWaterShare` (`livestock-tick-helpers.ts` lines 187-198), `reserveQualityReport` and husbandry penalties.
- Impact: an agent can self-attest `troughSpaces: 9999, flowLpm: 9999` for free and remove the sizing discount on drinkability, or be penalised by an earlier low claim it can simply overwrite.
- Fix: persist trough capacity only from an installed asset (housing kind or a bought trough), or charge for the claimed capacity; keep caller values advisory and echoed as ignored.

### Low

#### SW-11. Rotation gate is binary, not water-share based (prior L1)

- Evidence: `grazing.ts#rotationGate` lines 474-509 blocks only at freeze >= 0.5; `paddockWaterShare` (lines 539-547) is never a gate input, and `PaddockState` carries no share.
- Fix: refuse below a published minimum drinkable share and return the share in the gate result.

#### SW-12. Freeze curve base and ramp still unpublished (prior L2, partially resolved)

- Evidence: `livestock-reserves.ts#waterFreezeFraction` lines 100-110; `lat.md/nutrient-herd-detail.md` publishes only the -5 C and -15 C plateaus.
- Fix: document the full curve (0.25 at 0 C, +0.1 per degree to 0.75 at -5 C, flat to -15 C, 1 below).

#### SW-13. Heated-trough cap is a global blind literal (prior L3)

- Evidence: `water-operations.ts` line 555; `invariants-extra.ts` line 1342; `action=status` publishes `heatedTroughs` with no capacity (`registry/water-operations.ts` line 375); the cap failure returns no `used`/`max` data (line 556).
- Fix: one exported `MAX_HEATED_TROUGHS` constant, capacity in status and refusal data, and rank candidate herds by value x remaining freeze exposure.

#### SW-14. Water-ops alerts carry no enabling tool or structured ids

- Evidence: `water-operations.ts#waterOpsAlerts` (lines 1092-1132) returns only `{id, kind, message, severity}`; the fan-in can only infer a tool from message text (`observe-views.ts` lines 5091-5102), and the messages contain no tool name; `action=status` returns ids only (`registry/water-operations.ts` line 403).
- Fix: add `enablingTool: 'manage_water_ops'` and `data: { herdId | fieldId, action }` to each alert.

#### SW-15. `get_herd_status` water block is stale or zero when a `waterQuality` record exists

- Evidence: `foundation.ts` lines 615-638 read `herd.waterQuality.frozenFraction` (only stamped at Night, `livestock-tick.ts` line 314) and `qualityScore`; the fallback at lines 459-462 computes `waterFreezeFraction(tMinC)` without the heater flag. `drinkableSharePct` ignores trough sizing.
- Fix: publish a live projection from `waterSystemStatus` (freeze fraction, heater effective, supply) next to the persisted stamp, and pass the heated flag in the fallback.

#### SW-16. `stockWaterOutage` blocks fills from a stale check or an empty reserve even when nothing is frozen

- Evidence: `livestock-husbandry.ts#stockWaterOutage` (lines 1866-1886): the latest non-clear check of any age blocks the fill until a new clear check, and `waterQuality !== undefined && waterReserveL <= 0` blocks a refill even in summer. Callers: `registry-livestock.ts` fill (lines 2110-2123) and `animal-care.ts` (lines 404-416).
- Fix: bound check age to the current day (or the active freeze stamp), and apply the reserve clause only while water is actually unavailable (frozen/heated state), not merely empty.

#### SW-17. `setDrainageBlocked` reports success without changing state

- Evidence: `water-operations.ts#setDrainageBlocked` (lines 767-790) returns `{ok: true, state}` unchanged; the actual mutation is done by the tool wrapper calling `setOutletBlocked` (`registry/water-operations.ts` lines 319-331).
- Fix: perform the mutation in the engine function (single writer) or return a non-OK code so no other caller believes it blocked the outlet.

#### SW-18. `weatherYearFor` is dead code

- Evidence: `weather.ts#weatherYearFor` (lines 1707-1726) has no callers in `src/`, `tests/` or `scripts/`; `weatherYear` (lines 1698-1704) is used only by tests and `scripts/calibration-report.ts` line 468.
- Fix: route regime-aware callers to `weatherYearFor` or delete it so there is no second year-path authority.

#### SW-19. `waterSystemStatus` skips the freeze discount when no `water_system` structure exists

- Evidence: `water-operations.ts` lines 297-303: `structure === undefined && failedPumpAssetIds.length === 0 ? reserve : failed ? 0 : reserve * (1 - freezeFraction) * pumpServiceFactor`. The `freezeFraction` is still computed and returned, but not applied to supply.
- Fix: always apply the freeze share to supply; let the structure only decide the pump/service factor.

#### SW-20. Husbandry freeze-watch notice is advisory-only, sees one heating authority, and can be truncated away

- Evidence: `livestock-husbandry.ts` lines 494-507 pushes a plain string, with `effectiveWaterHeated({ herd })` only; line 607 returns `notices.slice(0, 3)`, and the freeze notice is appended after fly/brooder/creep/trough/ammonia entries. The tick turns the surviving strings into `HUSBANDRY_DISCIPLINE` notices with no `enablingTool` (`livestock-tick.ts` lines 989-1001).
- Fix: use the shared heating authority, emit the freeze watch as a structured notice with `enablingTool` and `data.herdId`, and reserve a slot so it cannot be truncated.

## Checked and working

- `waterFreezeFraction` is bounded, validated and the single curve used by reserves, paddocks, rations, checks and status (11 call sites).
- `reserveQualityReport` now consumes freeze, persisted quality and trough/flow sizing, and its usable shares match the mortality inputs.
- `updateLivestock` keeps frozen water in the physical reserve and consumes only the drinkable share; water shortfall reaches mortality, condition drift and production.
- `installTroughHeater` is a real, priced, persisted action, and it is honoured by the live tick through `heatedTroughs`.
- Rotation in normal AI tool calls derives temperature from persisted state, ignores caller `tMinC`, and refuses frozen paddocks through the shared `rotationGate`.
- `get_weather_forecast` exposes 1-7 day tMinC bands and fails closed without a run seed.
- The counterfactual lens id is registered and reachable (`COUNTERFACTUAL_LENS_IDS` -> `runAllLensCounterfactuals`), even though its arms only price a herd value patch (SW-10).
