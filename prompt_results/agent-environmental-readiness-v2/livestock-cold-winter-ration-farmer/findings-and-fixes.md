# Findings and fixes - livestock cold-winter ration (re-audit)

Re-audit after remediation, same lens (cold winter and wind-chill, 365-day
season, public tools). Evidence labels: **source-verified**,
**committed-artifact**, **runtime-probed**, **historical**. This run was
**static**: no test, check chain or season simulation was run, so every entry
below is source-verified (or explicitly labelled committed-artifact).
Line numbers are approximate anchors in the current tree.

The previous `findings-and-fixes.md` held **five** findings (H1, M1, M2, L1,
L2); the prompt calls it six, which is only true if the stage-6 water-readout
disagreement (a consequence of H1) is counted separately. Status against
current code:

- **Resolved:** prior M1, plus the stage-5 gap "numeric wind-chill index not
  published".
- **Partially resolved:** prior H1 (its readout half is now honest; its core
  default and dead outputs remain).
- **Still present:** prior M2, L1, L2.
- **New:** 13 findings (2 High, 6 Medium, 5 Low).
- **Open after this audit:** 17 findings - 2 High, 8 Medium, 7 Low
  (13 new plus 4 carried prior entries).

## Resolved since previous audit

- **Prior M1 - herd status is regime-blind: Resolved.** `get_herd_status`
  resolves its weather through
  `src/farmbench/tools/registry/foundation.ts#herdStatus` with
  `weatherForStateRead({ ..., climate: state.climate, ... })`
  (foundation.ts:325-330), and the observation herd cards receive
  `todayWeather` from
  `src/farmbench/engine/observe-views.ts#buildObservationContext`
  (observe-views.ts:4501-4506), also regime-aware. A cold-regime year now
  reads cold at the desk.
- **Stage-5 Low - numeric wind-chill index not published: Resolved.**
  `get_herd_status` publishes `thermal.windChillC`, `coldDanger`,
  `coldThreshold` and `shelterKind`
  (`src/farmbench/tools/registry/foundation.ts#herdStatus`,
  foundation.ts:596-613), and the herd card publishes `windChillC` /
  `coldDanger` (`src/farmbench/engine/observe-views.ts#projectHerdBlocks`,
  observe-views.ts:4160-4171), all from
  `src/farmbench/engine/livestock-depth.ts#coldStressIndex`.
- Re-checked and still correct: `RUMINANT_COLD_UPLIFT` = 0.12 and
  `MONOGASTRIC_COLD_UPLIFT` = 0.2 (grazing.ts:128-131);
  `winterRationForHousing` exists and is called by the live tick
  (grazing.ts:594-637, livestock-tick.ts:1358); `coldStressIndex` /
  `stressIsDangerous` / `COLD_DANGER_WINDCHILL_C` = -12
  (livestock-depth.ts:257, 290-306).

## Open findings

### High

#### N1. Water heating is a permanent free flag

- **Evidence:** `src/farmbench/tools/livestock/registry-livestock.ts` water
  fill sets `waterQuality.heated: true` whenever the caller passes
  `heated: true` (registry-livestock.ts:2482-2486) with no charge, no heater
  ownership check and no expiry. `water action=thaw` charges one hour
  (`WATER_THAW_CENTS_PER_HOUR` 1,800 x `WATER_THAW_HOURS` 1,
  livestock-constants.ts:37-38) and then also writes `heated: true`
  permanently (registry-livestock.ts:2330). `manage_water_ops action=heater`
  writes `heated: true` after its one-time 3,500-cent install
  (water-operations.ts:196-213). No code clears the flag: a search for
  `heated: false` / `heated: undefined` in `src/` finds only setters.
  `heated: true` is in `manage_livestock`'s provider schema
  (`src/farmbench/tools/input-schema-fallbacks.json`, plus
  `WATER_ACTION_ARG_KEYS` in input-schema-fallbacks.ts:26-34), so it is
  discoverable.
- **Impact:** one free `manage_livestock action=water waterAction=fill
  heated=true` call removes frozen water, thirst mortality and the ice-breaking
  cost for the rest of the run. The 1,800-cent thaw does the same, making the
  3,500-cent heater pointless.
- **Fix:** remove `heated` from the fill handler (echo it in `ignoredArgs`) and
  make `thaw` write only a same-day stamp (`stockWaterClearDay` and a zero
  `frozenFraction`), never `waterQuality.heated`. Keep
  `waterQuality.heated` owned solely by `installTroughHeater`
  (water-operations.ts:544-576). Add a test: after a heated fill/thaw at
  -10 C, the next Night still reports a positive frozen fraction.

#### N2. Water-heating authorities disagree; paid protection is ignored at Night

- **Evidence:** five different resolutions of "is the water heated":
  - Night tick: `herd.waterQuality?.heated || heatedTroughs` only
    (livestock-tick.ts:844; the same pair in
    `livestock-tick-helpers.ts#waterAvailabilityForHerd`:231-232).
  - Stock-water round and `waterSystemStatus`: herd flag, any paddock
    `waterHeated`, heated troughs, or a same-day thaw stamp
    (`water-operations.ts#stockWaterHeated`:170-185;
    `#waterSystemStatus`:269-316).
  - `get_winter_ration`: herd flag, paddocks and heated troughs but **no**
    thaw stamp (`src/farmbench/tools/registry/field-work.ts`:1878-1881).
  - Herd decision projection: herd flag only (observe-alerts.ts:4161).
  - `winterRationForHousing`: housing kind (grazing.ts:606; see N3).
- **Impact:** `heat_paddock_water` costs 2,500 cents
  (housing.ts#invokeHeatPaddockWater:968-1024) and `manage_water_ops
  action=trough` can charge 600 cents for ice-breaking
  (water-operations.ts#checkStockWater:579-651), yet neither protects a herd in
  the Night freeze/drink path. Worse, a paid ice-breaking round records
  `clear: false`, which makes `stockWaterOutage` true and blocks the next
  water fill/care (`src/farmbench/engine/livestock-husbandry.ts`:1866-1886)
  until a heater is installed and a clear re-check is run. `get_herd_status`
  can say `heaterEffective: true` (foundation.ts:636-637) on the strength of a
  paddock heater or thaw stamp while the same Night kills from thirst.
  Conversely the herd projection and the winter-ration tool disagree about the
  same trough.
- **Fix:** export one resolver, e.g.
  `effectiveWaterHeated({ herd, paddocks, waterOps, thawDay })` in
  `livestock-husbandry.ts` (extend the existing one at 717-733), and call it
  from livestock-tick.ts:844, livestock-tick-helpers.ts:232,
  water-operations.ts#stockWaterHeated, field-work.ts:1878 and
  observe-alerts.ts:4161. Pass `state.paddocks` and `stockWaterClearDay`
  everywhere. Add a test that a paid paddock heater yields zero frozen
  fraction in the Night tick.

### Medium

#### N3. Prior H1 - confined housing silently assumes heated water; its water outputs are dead

- **Prior status:** Partially resolved (re-scoped). The default is unchanged;
  one readout now supplies heater state explicitly.
- **Evidence:** `src/farmbench/engine/grazing.ts#winterRationForHousing`
  still resolves `const heated = input.waterHeated ?? input.housing ===
  'confined'` (grazing.ts:606) and the live tick still omits `waterHeated`
  (livestock-tick.ts:1358-1363). However, `frozenWaterFraction` and
  `iceBreakingHoursPerDay` (grazing.ts:562-566, 627-636) have **no consumer**
  outside grazing.ts itself: the tick reads only hay/silage
  (livestock-tick.ts:1364-1412), `livestock.ts` reads only
  `beddingKgPerHeadDay` (livestock.ts:438-446), and `livestock-nutrition.ts`
  reads only hay/silage (livestock-nutrition.ts:50-63). `get_winter_ration`
  passes `effectiveWaterHeated` explicitly (field-work.ts:1878-1889).
  `src/farmbench/engine/housing.ts#herdHousingSeams` still claims "moving
  stock into a barn now changes ration heating" (housing.ts:46-51).
- **Impact:** the documented housing-to-water-heating link is currently a
  no-op, so the readout and the reserve can disagree while the dead fields
  invite a future caller to trust them. The old High cash/labour bypass does
  not happen today because nothing consumes the outputs.
- **Fix:** `const heated = input.waterHeated ?? false;`, pass
  `effectiveWaterHeated(...)` at livestock-tick.ts:1358, and either consume
  `frozenWaterFraction`/`iceBreakingHoursPerDay` in `thermalReserveForHerd` /
  `waterAvailabilityForHerd` or delete them from `WinterRation`.

#### N4. Winter reserve coverage is computed at summer need and +10 C

- **Evidence:** `get_herd_status` builds its reserve report from the catalog
  base need (`animal.daily_feed_kg_per_head` / `daily_water_l_per_head`,
  foundation.ts:384-393), not the winter ration. The global alert feed calls
  `reserveAlerts(state)` with no options (observe-alerts.ts:3009), which
  defaults to `tMinC: DEFAULT_ALERT_T_MIN_C` = **10 C**, 5 kg feed and 30 L
  water per head (livestock-reserves.ts:747-749, 792-808;
  observe-alerts.ts:2857-2861). The herd decision projection uses the same
  defaults (observe-alerts.ts:4156-4163).
- **Impact:** the winter ration for a beef cow is 20 kg/day (12 hay + 8
  silage) versus the 12 kg catalog figure, and a dairy cow 33 versus 22 kg, so
  "feed days remaining" is overstated by roughly 50-67% (it divides by the
  summer need). Water cover is worse: the alert path assumes 30 L/head/day
  against a dairy cow's 80 L. Because
  `tMinC` is +10, `frozenWaterFraction` is always 0 in `reserveAlerts`, so the
  "water frozen" alert can never fire, and the nutrition projection's
  `waterDaysRemaining` uses a generic 30 L need.
- **Fix:** derive `dailyFeedKg` from `winterRationForHousing` at the day's
  `tMinC` (or reuse the tick's `feedNeedPerHead * 4`), pass the species water
  need, and call
  `reserveAlerts(state, { tMinC, heatedWater, dailyFeedKgPerHead, dailyWaterLPerHead })`
  from `domainObservationAlerts`. Replace `RESERVE_REPORT_INPUT` in
  observe-alerts.ts:2857-2861.

#### N5. Housing economics are published but not settled

- **Evidence:** `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX`
  publishes `feedMultiplier` (free-range 1.08, pasture 0.9), 
  `housingCostCentsPerHeadDay` (confinement 2, freestall 3, brooder/pen 1),
  `diseaseMortalityPerDay`, `predationTakeSharePerNight` and
  `nightHealthBonus` (housing.ts:188-285), and `get_herd_guide` returns them
  to the agent (housing.ts:1076-1087). The only consumers of the matrix are
  the welfare points (livestock-welfare.ts:117) and the egg premium
  (housing.ts:298-301). `create_housing` posts no cost and accepts caller
  capacity (capped only by one barn's square footage, housing.ts:258-421),
  and occupancy/capacity are per housing entry
  (`housingOccupancy`, housing.ts:647-661), so N entries in one barn each get
  the barn's full headroom.
- **Impact:** confinement winter housing is free shelter: no capital beyond
  the existing barn, no per-head/day cost and no feed trade-off, while the
  guide tells the agent those costs exist. The winter-housing decision is
  therefore dominated by "house everything".
- **Fix:** either settle the bands (charge
  `HOUSING_GUIDE_MATRIX[kind].housingCostCentsPerHeadDay` per housed head per
  day, apply `feedMultiplier` in the ration, and use the disease/predation/
  night bands in the tick) or remove them from the matrix and the guide.
  Bound total assigned head across housing entries that share one structure,
  and charge or require a structure for `create_housing`.

#### N6. Bedding inventory, bedding care and bedding penalties are disconnected

- **Evidence:** the Night tick consumes `straw-bedding` at
  `dailyBeddingKg(1) * WINTER_BEDDING_MULTIPLIER` and sets a boolean
  `beddingShort` (livestock.ts:438-446, 487-534). Only poultry health reads
  that boolean (`adjustedHealthPct`, livestock-tick.ts:371-390). The
  `winterBeddingShortfall` health/output debit is driven by bedding **age**,
  not inventory, and returns inactive when `beddingAgeDays === null`
  (livestock-husbandry.ts:799-816). The `bedding` care task costs 0 cents and
  does not draw straw, yet it resets `lastBeddingDay` (care.ts:69-75,
  559-561).
- **Impact:** running out of straw costs ruminants nothing beyond a notice,
  a herd that has never been bedded escapes the winter penalty entirely, and
  the free bedding task can keep the age penalty at zero without consuming
  bedding. The notice text "housed stock health is slipping" (livestock.ts:532)
  is false for ruminants.
- **Fix:** debit straw in the bedding care task (or refuse it when inventory
  is empty), add a ruminant health/output debit from `beddingShort` in
  `finalizeHerdTick` mirroring `WINTER_BEDDING_SHORTFALL_*`, and either treat
  a null bedding age as stale in freezing weather or seed `lastBeddingDay` at
  herd creation.

#### N7. Cold-wet risk is reported for herds the Night tick skips

- **Evidence:** `assessColdWetNewborn` is called unconditionally in the
  observation (`observe-views.ts`:4213-4231) and in `get_herd_status`
  (foundation.ts:644-657); an undefined `shelterKind` defaults to `open`
  inside the helper (livestock-ration.ts:1291-1300). The Night tick calls it
  only when `herd.shelterKind !== undefined || newborn`
  (livestock-husbandry.ts:559-582).
- **Impact:** a herd with no shelter record is shown `coldWetRisk: true` but
  pays nothing, while an explicitly `open` herd pays; never assigning shelter
  is strictly better than assigning open pasture.
- **Fix:** gate the two readouts the same way, or default `shelterKind` to
  `open` when a herd is created so the tick scores the exposure the readout
  shows.

#### N8. Cold-snap, blizzard and winter-storm events carry no cold load

- **Evidence:** `cold_snap` is in the event catalog with
  `affected_systems: [weather, livestock, apiary, structures]`
  (catalog/data/events/events.json) but the event system gives it no physical
  effect: triggering it only records an `EventState` and an `EVENT_COLD_SNAP`
  notice (events.ts:1063-1075), and only `heat_dome` gets a `tMaxUpliftC`
  (events.ts:833-871) consumed by `resolveWeatherForDay`
  (weather.ts:2102-2112). `cold_snap` is also absent from the storm
  outage/damage id sets (events.ts:413-432), so even its `structures` affected
  system does nothing. It has no month gate either (the live gates at
  events.ts:818-832 cover only heat dome and derecho).
- **Impact:** the named winter hazards the agent is warned about do nothing to
  temperature or livestock; a cold snap can even fire in July. Preparation
  for them cannot pay off, which is exactly the "winter is cosmetic" failure
  the lens asks about.
- **Fix:** give `cold_snap` (and `blizzard`/`winter_storm` if intended) a
  `tMinDepressionC` in `resolveWeatherForDay`, mirroring the heat-dome uplift,
  gate it to the winter months under `liveHazardTriggersEnabled`, and let the
  livestock thermal bands consume it. Otherwise drop `livestock`/`weather`
  from its affected systems.

#### N9. Prior M2 - winter switch, cold uplift and bedding multiplier are calendar-only

- **Prior status:** Still present.
- **Evidence:** `winterActive = !isPastureGrowingSeason(cropYearDay)` with a
  fixed day 1-245 growing season (grazing.ts:168-180, 605-628). The cold uplift
  is applied **only inside** `if (winterActive ...)`:
  livestock-tick.ts:1357 wraps the monogastric `tMinC < 0` branch at
  1402-1412, and the stored ration's uplift is likewise zero outside winter
  (grazing.ts:617-626). Bedding gets the 1.5x multiplier only in the same
  window.
- **Impact:** a freezing March/April or October day during days 1-245 raises
  no feed or bedding demand, and a warm November still forces winter rations.
  The climate regime (`cool` -2 C) cannot move the switch.
- **Fix:** at minimum, move the `tMinC < 0` uplift branch out of the winter
  block so freezing days always raise demand; better, require frost
  (`tMinC < 0`) or standing forage below a floor before forcing winter
  rations, and publish which rule fired in `get_winter_ration`.

#### N10. Forecast and water-system reads are regime-blind

- **Evidence:** `get_weather_forecast` calls
  `forecastWeatherWithConfidence(seed, targetDay, horizonDays, issuedDay)`
  without climate (`src/farmbench/tools/registry/observe.ts`:552-560).
  `forecastWeather` only consults climate when a `fieldId` or
  `climateCatalog` is supplied (weather.ts:635-656), so the observation's
  3-day `forecastOutlook` (observe-views.ts:2356-2365, field has neither) is
  also regime-blind. `waterSystemStatus` and `checkStockWater` use
  `dailyWeather(seed, day)` directly (water-operations.ts:284, 588), and the
  forage forecast does too (observe.ts:569). Current-day herd reads are
  regime-aware (foundation.ts:325-330).
- **Impact:** in a cool regime (-2 C) the agent's forecast and water readout
  can be 2 C warmer than the weather the Night tick settles, around the 0 C
  freeze and -12 C wind-chill thresholds. The same farm shows two climates
  within one observation.
- **Fix:** make `forecastWeather` resolve its regional truth through
  `weatherForStateRead` (or apply `field.climate` even without a `fieldId`/
  catalog) at weather.ts:635-656, then pass `{ climate,
  yearIndex }` at observe.ts:555-560 and observe-views.ts:2356-2365, and
  replace `dailyWeather(seed, day)` with
  `weatherForRunDay({ seed, climate, yearIndex, day })` in
  water-operations.ts:284/588 and observe.ts:569.

### Low

#### N11. Prior L1 - cold uplift is flat, not wind-chill or degree scaled, and not published

- **Prior status:** Still present.
- **Evidence:** `RUMINANT_COLD_UPLIFT` 0.12 / `MONOGASTRIC_COLD_UPLIFT` 0.2
  apply as a single step below 0 C (grazing.ts:128-131, 611-616;
  livestock-tick.ts:1402-1412), with no band for -5, -15 or -25 C and no read
  of `coldStressIndex`. The applied uplift is not a published line item on the
  herd record (only the resulting kg in `get_winter_ration`).
- **Fix:** scale the uplift between published bands (e.g. 0 at 0 C, the plan
  midpoint at -10 C, the top of the plan band at -20 C) using the same
  `coldStressIndex` the danger warning uses, and publish `coldUpliftFactor` on
  the winter-ration readout.

#### N12. Prior L2 - winter bedding is a flat 1.5x multiplier

- **Prior status:** Still present.
- **Evidence:** `WINTER_BEDDING_MULTIPLIER = 1.5` (grazing.ts:140-141,
  627-628), independent of temperature, precipitation or wind.
- **Fix:** scale it by `tMinC` and wet weather (wet bedding spoils faster), or
  document it as a pure calendar peak.

#### N13. Thermal bands are applied 4x for health and 1/4x for mortality

- **Evidence:** `thermalBandsForDay` returns a **daily** health penalty
  (1.5 at tMin <= -20, 0.5 at <= -15; nothing between -15 and 0) and an
  annualized mortality 0.03/365 (livestock-ration.ts:1155-1160). The health
  penalty is subtracted in `adjustedHealthPct` on every tick, i.e. four times a
  day (livestock-tick.ts:591-603), while mortality is divided by four and only
  added on Night (`thermalMortality / 4`, livestock-tick-helpers.ts:456-468).
- **Impact:** the same published band is 16x stronger for health than for
  mortality relative to its own units, and a calm -14 C day has no thermal
  effect at all.
- **Fix:** settle one phase basis: either apply the daily bands once per day
  (health included) or drop the `/ 4` on the Night settlement, and add a band
  between 0 and -15 C.

#### N14. `dailyMortality`'s thermal, crowding, disease and age inputs are never supplied live

- **Evidence:** the only live caller passes head, condition, health, feed and
  water (`settleMortality`, livestock-tick-helpers.ts:447-455); the function
  supports `thermalStress`, `overcrowding`, `diseaseSeverity`, `ageClass`,
  `neonatalCover`, `newbornShare` and `deficiencySeverity`
  (livestock-reserves.ts:34-50, 194-268). Thermal, crowding and disease are
  settled separately instead.
- **Impact:** the documented cause list in `dailyMortality` is misleading and
  the `thermal` branch is dead in the live path.
- **Fix:** pass `thermalStress` from the tick's thermal penalty and remove the
  inputs that remain unused, or delete the dead branches.

#### N15. `WINTER_BEDDING_SHORT` and `WATER_AVAILABILITY_LOW` have no enabling-tool mapping

- **Evidence:** `BEDDING_SHORT` maps to `husbandry_task` in the notice
  enabling-tool table (observe-alerts.ts:4508), but `WINTER_BEDDING_SHORT`
  (emitted at livestock.ts:529-531) and `WATER_AVAILABILITY_LOW`
  (livestock-tick-helpers.ts:241-253) do not appear in that table, so they
  surface as passive notices (`observe-views.ts`:5184-5204 splits actionable
  from passive exactly on that field).
- **Fix:** add
  `WINTER_BEDDING_SHORT: 'husbandry_task'` and
  `WATER_AVAILABILITY_LOW: 'manage_water_ops'` to the table, and give the
  water notice the frozen share and an enabling action in its message.

#### N16. Shelter relief is applied twice to the wind-chill leg

- **Evidence:** `thermalReserveForHerd` already multiplies the added
  wind-chill penalty by `shelterThermalRelief(...).coldFactor`
  (livestock-tick.ts:238-243), then `mitigateThermalLoad` multiplies the
  whole cold leg (which includes that added penalty) by `coldFactor` again
  (livestock-ration.ts:1092-1097).
- **Impact:** in a barn the wind component is cut to 1% instead of 10%; a
  windbreak gets 36% instead of 60%.
- **Fix:** drop `windCut` from `addedPenalty` and let `mitigateThermalLoad`
  apply shelter once, or keep `windCut` and exclude the wind leg from the
  mitigated cold leg.

#### N17. `move_herd` schema and shelter seam

- **Evidence:** the provider schema for `move_herd` lists no `paddockId` even
  though the handler reads it (housing.ts:442-457; input-schema-fallbacks.json
  `move_herd`). The handler also reads caller `heated`/`waterHeated`
  (housing.ts:500-504) and upgrades `shelterKind` (pen windbreak -> barn,
  pasture open -> shelter) with no heater-ownership check or charge, while the
  dedicated `manage_livestock action=shelter` charges 8,000/22,000/60,000
  cents for the same kinds (registry-livestock-followups.ts:1021-1027). The
  provider schema does not advertise `heated`, so this is a latent
  caller-trust seam rather than a discoverable one.
- **Fix:** add `paddockId` to the `move_herd` schema; derive `shelterKind`
  only from the housing kind, or reuse the shelter fee/heater state for the
  `heated` upgrade.

## Checked and working

- Ruminant/monogastric cold uplifts are applied in the live Night tick inside
  the winter window, and the stored hay/silage ration embeds the same uplift
  (livestock-tick.ts:1357-1412; grazing.ts:611-626).
- Winter rations, silage-quality adjustment and top-up accounting are real:
  stored hay/silage is debited from inventory, unconsumed top-up stays in the
  herd reserve, and only consumed stored value is charged
  (livestock-nutrition.ts#topUpWinterReserve:1046-1086;
  livestock-tick.ts:1364-1401, 1621-1623).
- Bedding demand consumes and charges straw, and stale bedding drives
  health/output penalties and mastitis pressure (livestock.ts:487-534;
  livestock-husbandry.ts:584-594; livestock-tick.ts:1078).
- Wind chill uses the standard NWS metric formula, shares the -12 C danger
  threshold with the detail bands, is computed from regime-aware tMin/wind in
  the tick, and is reduced by shelter (livestock-depth.ts:257, 290-306;
  livestock-tick.ts:228-252).
- Reserve coverage and shortage mortality are live and consistent with their
  alerts in `reserveQualityReport` (livestock-reserves.ts:272-284, 295-377).
