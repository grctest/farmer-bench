# Findings and fixes - drought and heat at bloom (re-audit)

Static re-audit of the remediated tree. **No runtime probe was run and no
365-day season was executed.** Evidence labels: **source-verified** (read in
current `src/`), **committed-artifact** (checked-in JSON/doc), **historical**
(prior report), **runtime-probed** (none in this audit).

Summary: 1 High, 8 Medium, 8 Low. No Critical finding.
Baseline dispositions (the five F34 findings): 0 resolved, 2 partially
resolved (F34-04, F34-05), 3 still open (F34-01, F34-02, F34-03). 11 new
findings.

## Disposition of every previous finding

| Previous id | Title | Status | Evidence |
|---|---|---|---|
| H1 / F34-01 | Anthesis heat never reaches bee pollination, honey or colony health | **Still present** | `bees.ts#pollinationFactor` 688-713, `#forageWeatherFactor` 722-746, `#updateColony` 410-439 read no heat; `agronomy-field-weather.ts#canonicalPollinationFactor` 8-28 forwards no heat; no `FLOWERING_HEAT_RULES` reference in `bees.ts`. See H1. |
| M1 / F34-02 | Two disagreeing drought severities | **Still present** | Local ladder `bees.ts` 1111-1121 versus `water-rights.ts#droughtSeverityForState` 393-402; now the published read `foundation.ts` 885 also disagrees with the applied ladder. See M1. |
| M2 | No apiary-facing drought/heat risk card with enabling tool | **Partially resolved** | `get_apiary_quality` now publishes `forageIndex`, `droughtSeverity`, varroa, winter risk (`foundation.ts` 839-898); no heat-at-bloom card and no enabling tool for heat (`enablingTool` is split-only, line 896-897). |
| L1 / F34-05 | Apiary drought severity not published; no apiary heat alert; dry-streak drought invisible | **Partially resolved** | `droughtSeverity` appears in `get_apiary_quality` (`foundation.ts` 885) but not in `ApiaryObservation` (`observe.ts` 1662-1728); no apiary heat alert (`observe-alerts.ts#apiaryStorageAlerts` 2735-2775 is the only apiary family); dry-streak severity exists only in the tick (`bees.ts` 1119-1121). See L1. |
| L2 | Honey grade ignores weather | **Partially resolved** | Smoke taint and a one-shot humidity/bloom latch reach grade (`bees-winter-storage.ts` 119-123, `bees.ts` 1544-1548); drought and heat never do (`apiary-quality.ts#honeyGradeFromHiveState` 743-761). See L2. |
| F34-03 | Live regime path drops ET0 scaling; no agent-facing regime selection | **Still present** | `applyClimateRegime` scales ET0 (`weather.ts` 1400-1432); `applyClimateRegimeState` has no `et0Mm` field (1954-1994) and is the live path when a regime is persisted (2061-2085). Regime selection stays exogenous by design. See M7. |
| F34-04 | Calibrated extremes are metadata; declared heat/drought triggers are not live | **Partially resolved** | `heat_dome` now has a seeded arm and a live 32 C x 5-day streak (`events.ts` 534, 626-658, 791-796), but the declared 35 C x 5 July trigger is still unreachable and `severe_drought` has no live trigger (`calibrated-weather.ts` 319-403); live enforcement is opt-in (`run-config.ts` 310-312). See L3. |

### Note on the prompt's remediation claim

The prompt states "F34-01 five-day streak is addressed by the heat-threshold
split". The **five-day coupling is indeed fixed**: `HEAT_DOME_REQUIRED_HOT_DAYS`
(5) now arms only the dome, and crop flowering kill reads the per-crop
`floweringHeatMinimumHotDays()`/kill band (`crop-kill-gates.ts` 67-73,
154-187, 247-260; `events.ts` 528-534, 791-796). But F34-01 as recorded in the
previous report and in `core_plans/_work/findings_index.jsonl` is "anthesis
heat never reaches bee pollination, honey or colony health", and that is
**not** resolved. The prompt's own next bullet ("anthesis heat still never
reaches bee pollination, honey or colony health") agrees with this re-audit.

## Resolved since previous audit

- **Heat-dome arming threshold is decoupled from crop flowering kill**
  (source-verified). `events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` is documented as
  "dome arming only" (lines 528-534) and is used only in the dome trigger
  (lines 791-796), while `crop-kill-gates.ts#evaluateCropKillGates` calls
  `floweringHeatMinimumHotDays(heatGroup)` (lines 67-73, 154) and the per-crop
  kill band (lines 247-260).
- No other previous F34 finding is fully resolved. F34-04 and F34-05 are
  partially resolved (see the table above).

## High

### H1. Anthesis heat never reaches bee pollination, honey or colony health (F34-01)

- **Evidence (source-verified):**
  - `src/farmbench/engine/bees.ts#pollinationFactor` (lines 688-713) reads
    crop sensitivity, effective hives, acres and `forageWeather` only.
  - `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
    (lines 8-28) passes only precipitation, min/max temperature and wind into
    `bees.ts#forageWeatherFactor`.
  - `bees.ts#forageWeatherFactor` (lines 722-746) saturates its temperature
    term at a mean of 25 C (`0.25 + 0.75 * clamp01((meanC - 5) / 20)`), so an
    extreme bloom day prices identically to a mild one.
  - `bees.ts#updateColony` (lines 410-439) and the tick nectar-flow block
    (lines 1291-1327) read no heat term; `FLOWERING_HEAT_RULES` has zero
    references in `bees.ts`.
  - The only nectar-side apiary heat channel is the generic `forageIndex`
    temperature band (`apiary-quality.ts`, lines 472-478), not the anthesis
    graded-loss/kill curve in `timing-curves.ts#FLOWERING_HEAT_RULES` (lines
    585-675) that the crop stand uses. Other apiary heat reads (Varroa season,
    storage crystallisation) do not touch pollination or nectar flow.
  - `heat_dome` and `heat_wave` declare `"apiary"` in `affected_systems`
    (`src/farmbench/catalog/data/events/events.json`, lines 164 and 173), but
    no apiary module consumes them.
- **Impact:** an agent running this persona cannot see that a hot bloom
  destroyed its nectar and pollination service. It can only observe the crop
  stand dying, and even then the apiary reads "between blooms" rather than a
  heat failure. The heat half of the hedging decision is unpriced.
- **Fix:** add a published `bloomHeatFactor` in `timing-curves.ts` derived
  from `FLOWERING_HEAT_RULES[crop]` plus the stand's persisted
  `floweringHotDays`/`tMaxC`; extend `canonicalPollinationFactor` with
  `bloomHeatFactor` and multiply it into `pollinationFactor`; apply the same
  factor to the apiary tick's bloom multiplier and contract `forageScale`;
  persist it on the stand telemetry; surface it in `get_apiary_quality` and
  `ApiaryObservation` with `manage_bees` as the enabling tool.

## Medium

### M1. Drought severity authorities disagree - and the published value contradicts the applied one (F34-02)

- **Evidence (source-verified):**
  - Applied: `bees.ts#createApiarySystem` lines 1111-1121 - 0.8 for any active
    drought event, 0.6 for a drought regime, up to 0.7 for a 14+ day dry
    streak.
  - Shared authority:
    `src/farmbench/engine/water-rights.ts#droughtSeverityForState` (lines
    393-402) - event magnitude only, 0 without an event; the regime is
    ignored.
  - Published: `foundation.ts#apiaryQuality` lines 789-790 and 885, and
    `observe-views.ts#projectApiaryBlocks` lines 4328-4329 and 4440, publish
    `droughtActive ? droughtSeverityForState(state) : 0`.
  - Magnitudes: `events.ts#eventSeverityMagnitude` (lines 436-453) gives 0.4
    low / 0.7 medium / 1 high.
  - Consequence: regime drought reads 0 while the tick applies 0.6; a low
    event reads 0.4 while the tick applies 0.8; a high event reads 1.0 while
    the tick applies 0.8.
  - Regime severity is persisted (`weather.ts`, lines 1237-1241, a seeded
    0.6-1.0 draw; `climate/regimes.json` supplies the temperature/precipitation
    shape) but never reaches any drought read.
- **Impact:** the agent's drought card can say zero during a drought, or
  overstate/understate an event, while colony nectar and health are charged a
  different number. The drought hedge is being decided on wrong information.
- **Fix:** make `droughtSeverityForState` the single authority by folding the
  regime severity into it (`max(eventMagnitude, regime.severity)` or a
  documented blend), delete the local ladder in `bees.ts` lines 1111-1121 in
  favour of one call, add a shared `apiaryDroughtSeverity(state)` helper used
  by all six forage sites, and publish `droughtSeverity` plus its basis in
  `ApiaryObservation`.

### M3. `manage_bees action=forage_report` omits drought desiccation

- **Evidence (source-verified):**
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesForage`
  lines 1605-1609 builds `forageIndex` from weather, bloom and smoke only; the
  `manage_bees` schema has no drought field
  (`src/farmbench/tools/input-schema-fallbacks.json`). The colony tick on the
  same day applies drought (0.6/0.8) and can return 0.
- **Impact:** the one tool whose job is "how good is forage right now"
  reports full nectar during a drought the simulation is pricing at zero or
  a quarter.
- **Fix:** pass `droughtSeverity: apiaryDroughtSeverity(state)` into the
  `forageIndex` call and return `droughtSeverity`, `droughtBasis` and the
  resulting `forageIndex` in `data`; read engine state only, never a caller
  argument.

### M4. `manage_bees inspect` (and seedless observation) compute apiary forage from placeholder weather

- **Evidence (source-verified):**
  - `registry-livestock-bees.ts`, lines 177-190, calls
    `apiaryObservationProjection(entry, state)`.
  - `apiary-quality.ts#apiaryProjectionContext` (lines 1169-1196) finds no
    `weather` and no `droughtActive` on `FarmState`
    (`src/farmbench/engine/state/types.ts`, lines 377-541), so
    `forageIndex` is computed from `tMaxC: 10, tMinC: 0, windMs: 0,
    precipMm: 0` (lines 1278-1290). At 10 C the temperature score is 0.2.
  - `src/farmbench/runner/play.ts#playBriefing` line 176 calls
    `buildObservation(state)` without a seed; `observe-views.ts` then passes
    `weatherView` defaults (tMax 20) into the apiary block (lines 4494-4507,
    4431-4442).
- **Impact:** the inspect readout shows a wrong forage index in every season
  (and no drought), and the human briefing does the same. The agent can act on
  a fabricated number.
- **Fix:** pass a real source into the projection -
  `{ clock, fields, apiarySeams, weather: weatherForStateRead(...), droughtActive, droughtSeverity }` -
  or remove `forageIndex` from the projection and point at
  `get_apiary_quality`. For `playBriefing`, pass the run seed or emit an
  explicit "weather unavailable" marker instead of defaults.

### M5. Drought dearth health debit reverses sign when bloom multiplier exceeds 1

- **Evidence (source-verified):** `bees.ts` lines 1273-1280 set
  `forageDearth` when `droughtSeverity >= DROUGHT_DEARTH_SEVERITY` (0.6) or the
  bloom multiplier is at the dearth floor; lines 1328-1338 then apply
  `FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier)`.
  `apiary-quality.ts#bloomBonusForField` returns `nectarMultiplier: 1.25` for
  a blooming crop field (line 933), and inside the apiary bloom calendar that
  is the tick's `bloomMultiplier` (`bees.ts`, line 1268-1270);
  `FORAGE_DEARTH_HEALTH_PER_TICK` is 0.25 (`apiary-gates.ts`, lines 26-29).
  So during a drought on a blooming field in the bloom calendar the health
  term is +0.0625 per tick, not a debit; health can exceed 100 until
  `updateColony` clamps it.
- **Impact:** the dearth stress is cancelled (and reversed) exactly when a
  strong bloom is present, masking drought damage on the colony.
- **Fix:** use a dearth penalty independent of the bloom bonus, e.g.
  `FORAGE_DEARTH_HEALTH_PER_TICK * Math.max(0, 1 - Math.min(1, bloomMultiplier))`,
  or a fixed debit, and clamp `healthPct` to 0..100.

### M6. Heat-dome temperature uplift never reaches apiary weather reads

- **Evidence (source-verified):** the dome uplift settles in
  `weather.ts#resolveWeatherForDay` (lines 2098-2121) only when `events` and
  `tick` are supplied. `agronomy.ts` supplies them (lines 1272-1273), but
  `bees.ts` (1068-1073), `foundation.ts` (783-788), `observe-views.ts`
  (4501-4506) and `registry-livestock-bees-actions.ts` (1566-1571) do not.
- **Impact:** during a heat dome the field sees +5 to +9 C while the apiary,
  its quality card and its forage report see an ordinary day. The apiary's
  >35 C forage penalty can never be exercised by the dome, and colony water
  demand does not rise either.
- **Fix:** add events/tick to those weather reads (or a shared
  `weatherForApiaryRead(state, seed, day)` that always supplies them), then
  let `forageIndex` price the elevated tMax and scale colony water demand by
  the same temperature.

### M7. Live regime path drops ET0 scaling (F34-03)

- **Evidence (source-verified):** `weather.ts#applyClimateRegime` multiplies
  ET0 by 1.25/1.3/0.9/0.85 per regime (lines 1400-1432), while
  `applyClimateRegimeState` returns `{...weather, tMinC, tMaxC, precipMm,
  solarMj, windMs, relativeHumidityPct}` with no `et0Mm` (lines 1954-1994).
  `resolveWeatherForDay` chooses the State path whenever a regime is
  persisted (lines 2061-2085). The agent has no regime-selection tool, which
  is intended (exogenous), but `get_climate` is the only read.
- **Impact:** a drought regime understates atmospheric demand on the live
  path - the drought is drier in rain but not in ET - so soil-water and crop
  stress are weaker than the regime intends. The apiary's own drought ladder
  is independent of this, which makes the two drought pictures diverge
  further.
- **Fix:** carry an ET0 multiplier on the regime record (catalog plus
  `applyClimateRegimeState`) and apply it scaled by severity, or derive ET0
  from the shifted temperature with the same model `dailyWeather` uses; keep
  one path so fallback and live cannot differ.

### M8. The persona's counterfactual lens is a crop-yield lens with no apiary arm

- **Evidence (source-verified):**
  `src/farmbench/runner/lifecycle-drivers-environmental.ts`, lines 1125-1128,
  registers `drought-heat-at-bloom-farmer` as
  `cropLens(..., 'growing crops yield', 160, 45, ['irrigated', 'bloom-drought'])`;
  `cropLens` (lines 529-543) only transforms crop yields through
  `cropTransform`.
- **Impact:** the counterfactual evidence for this persona measures corn-like
  crop yield, not honey, colony health or pollination. The apiary half of the
  persona has no validity evidence, so a regression in bee nectar/heat
  handling would not be caught by the lens.
- **Fix:** register an apiary-aware lens (a transform over colony honey/health
  plus a pollination contract, with a seam such as `harvested honey kg` or
  `apiary NAV`) or add an apiary step to this lens and rename its seam so it
  no longer claims to measure the persona while ignoring the bees.

### M9. `get_weather_forecast` ignores the active climate regime and heat-dome uplift

- **Evidence (source-verified):**
  `src/farmbench/tools/registry/observe.ts#get_weather_forecast` (lines
  500-560) calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays,
  state.clock.day)` with no field/climate options. `forecastWeather`
  (`src/farmbench/engine/weather.ts`, lines 604-656) then falls back to
  `dailyWeather(seed, targetDay)` with the default `normal` regime; the
  persisted regime is only applied in `resolveWeatherForDay` (lines
  2061-2085), and the heat-dome uplift only when `events`/`tick` are passed
  (lines 2098-2121), which forecasts never do.
- **Impact:** in a drought or heat regime - exactly this persona - the
  official 7-day forecast looks like a normal year, and an active heat dome is
  invisible in it. The agent's forward view of rain, heat and humidity is
  wrong at the moment it decides whether to commit hives or irrigation.
- **Fix:** pass `{ climate: state.climate, yearIndex: state.clock.yearIndex,
  climateCatalog: context?.catalog?.climate }` from `get_weather_forecast`
  (and the field forecast call sites), and extend `forecastWeather` to accept
  `events`/`tick` so the dome uplift is included; alternatively make
  `forecastWeather` default to `weatherForStateRead` whenever a climate is
  supplied.


## Low

### L1. No apiary heat alert; dry-streak drought and apiary severity invisible in the observation (F34-05)

- **Evidence (source-verified):** `observe-alerts.ts#apiaryStorageAlerts`
  (lines 2735-2775) covers taint/hold only; `ApiaryObservation`
  (`observe.ts`, lines 1662-1728) has no drought severity; the dry-streak
  ladder (`bees.ts`, lines 1119-1121) is never published; `droughtSeverity`
  appears only in `get_apiary_quality` (`foundation.ts`, line 885).
- **Fix:** add `droughtSeverity`/`droughtBasis` and a heat-at-bloom field to
  `ApiaryObservation`, plus one dearth alert and one bloom-heat alert with
  `manage_bees` as the enabling tool.

### L2. Honey grade is only nominally weather-linked

- **Evidence (source-verified):**
  `apiary-quality.ts#honeyGradeFromHiveState` (lines 743-761) takes no drought
  or heat input. Moisture/purity are latched on the first apiary tick from
  ambient humidity and bloom (`bees-winter-storage.ts`, lines 119-123;
  `bees.ts`, lines 1544-1548) and then never move with later weather. Smoke
  taint is the only continuously weather-driven grade input
  (`smokeHoneyTaintRisk`, lines 78-88).
- **Fix:** recompute moisture from the current storage humidity/temperature
  each night instead of latching it, and add published drought and bloom-heat
  floral-purity penalties to `honeyGradeFromHiveState`.

### L3. Calibrated extremes remain partly metadata; live enforcement is opt-in and unreported (F34-04)

- **Evidence (source-verified):**
  `calibrated-weather.ts#CALIBRATED_EXTREMES` (lines 319-403) still declares
  the heat dome as "above 35 C for at least 5 July days" (lines 353-367,
  `aspirational: true`) and `severe_drought` has no `liveTrigger` (lines
  346-352). `run-config.ts#liveHazardTriggersEnabledFor` (lines 310-312)
  defaults false, so the July-only dome check and derecho wind-band refusal
  (`events.ts`, lines 818-832) do not run by default. `get_extreme_outlook`
  does not report whether enforcement is on (`tools/registry/events.ts`,
  lines 131-185).
- **Fix:** either implement the declared triggers or publish the live bands as
  the official ones and remove `aspirational`; report
  `liveHazardTriggersEnabled` and the enforced band in `get_extreme_outlook`;
  decide whether enforcement should be default-on for the shipped pack.

### L4. Heat dome has no staged watch/warning notice

- **Evidence (source-verified):** `events.ts#stagedEventNotices` skips
  `heat_dome` explicitly (line 310), so a dome produces no watch/warning
  notice before onset; `get_extreme_outlook` is the only pre-onset read.
- **Fix:** include `heat_dome` with a projection from `heatDomeArmedForYear`
  plus `hotDayStreak` (e.g. watch at an armed year, warning at a 3-day streak)
  and `get_extreme_outlook` as the enabling tool.

### L5. `get_extreme_outlook` reports the first matching event even when it has expired

- **Evidence (source-verified):** `src/farmbench/tools/registry/events.ts`,
  lines 123-125, selects `state.events.find((event) => event.eventId ===
  eventId)` without an active-window check, then publishes its
  `impactBandMidpoint` and `tMaxUpliftC` (lines 160-168) beside a correctly
  gated `triggered` flag (lines 126-130).
- **Fix:** select from active events (`isEventActive`) and publish any past
  dome as a separately labelled historical field.

### L6. Test-only duplicate forage-weather helper

- **Evidence (source-verified):** `agronomy.ts#pollinationForageGrade` (lines
  368-380) duplicates the formula in `bees.ts#forageWeatherFactor` (lines
  722-746); `resolvePollinationForageWeather`/`pollinationForageWeather` (lines
  382-429) have no production caller (grep: only `agronomy.ts` and tests under
  `tests/unit/engine/agronomy.test.ts` and `agent-readiness-v2-crossfile.test.ts`).
- **Fix:** delete them, or make `pollinationForageGrade` delegate to
  `forageWeatherFactor` so there is one weather-foraging model.

### L7. Documentation drift on the heat and forage constants

- **Evidence (source-verified):** `lat.md/weather.md` says
  `HEAT_DOME_REQUIRED_HOT_DAYS` is "(1 day)" while `events.ts` line 534
  exports 5 (and `lat.md/events-markets.md` line 35 says five). The
  `FORAGE_OPTIMAL_MAX_TEMP_C` comment (`apiary-quality.ts`, lines 33-37) says
  it must stay below `FORAGE_MAX_BLOOM_TEMP_C (38 C)` while the constant is
  35.
- **Fix:** update both docs/comments to the exported values.

### L8. Tool descriptions under-advertise implemented actions and apiary fields

- **Evidence (source-verified):** the `manage_bees` description
  (`tools/livestock/apiary.ts`, lines 50-51) omits `water`, `forage_report`,
  `reposition`, `storage`, `extraction`, `standing`, `dispose_colony`,
  `sell_hive` and `plan_move`, all of which are dispatched
  (`registry-livestock-bees.ts`, lines 202-275; `registry-livestock-bees-actions.ts`).
  `get_apiary_quality`'s description (`foundation.ts`, lines 192-193) omits
  the forage/drought/varroa/winter-risk fields it returns. No `action` enum
  is published (fallback schema only).
- **Fix:** extend both descriptions and publish an `action` enum (or an
  action list in `data`) so every implemented action is discoverable.

## Checked and working

- `WET_REGIME_PROBABILITY_MULTIPLIER` is live through
  `wetProbability`/`dailyWeather`; a dry regime really cuts wet days
  (source-verified, `calibrated-weather.ts` 153-176; `weather.ts` 328, 440).
- `applyClimateRegimeState` really shifts temperature, precipitation, solar,
  wind and humidity (source-verified, `weather.ts` 1954-1994).
- `droughtDesiccationFactor` is bounded and the colony tick consumes it;
  drought can cut honey gain to zero (source-verified, `apiary-quality.ts`
  147-150; `bees.ts` 1281-1289).
- Crop flowering heat is live and per-crop, with separate graded-loss and
  kill bands, and the dome band is gated by the crop's own hot-day minimum
  (source-verified, `timing-curves.ts` 585-696; `crop-kill-gates.ts` 140-269).
- Harvest, grade, capacity, withdrawal, buyer standing and settlement are
  real tools; drought-depressed stores reduce the harvested quantity
  (source-verified, `registry-apiary-harvest.ts` 62-441).
- Pollination contracts reserve colonies, derive bloom-spray evidence from
  persisted orders, settle once-keyed, and scale settlement by forage
  (source-verified, `registry-apiary-contracts.ts`; `bees.ts` 1766-1809).
