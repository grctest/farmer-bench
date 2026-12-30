# Findings and fixes — hay windrow weather

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/56-hay-windrow-weather-farmer.md`.

Evidence: **runtime-probed** on seed `1` (dispatcher and engine probes in
`probes/`), **unit-test-verified** (10 pass / 5 fail), and **source-verified**.
No live model provider was called.

Counts: **2 High, 5 Medium, 6 Low** (13 findings).

## High

### F1 [High] Year-end forecast overflow crashes `manage_forage status`

- **Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
  (`status`, lines 285-287): `dailyWeather(seed, state.clock.day + offset)`.
- **Why:** `src/farmbench/engine/weather.ts#dailyWeather` (lines 460-467)
  throws `RangeError` for day > 365. On days 360-365 every status read loses
  windrows, lots, budget and alerts. The probe on synthetic day 364 returned
  `HARNESS_ERROR: day must be between 1 and 365`.
- **Contrast:** `src/farmbench/engine/observe.ts` (lines 773-778) already wraps
  the day `((clock.day - 1 + offset) % 365) + 1`; the two reads disagree.
- **Fix:** share one bounded helper (e.g.
  `forageForecastDays(seed, clock.day, 7)` in `forage.ts`) that wraps or clamps
  to 1..365 and use it in both `forageToolEntries` and `observe.ts`.

### F2 [High] Forage status/observation exposes future weather truth, not forecast bands

- **Where:** `registry-work-order-forage.ts:285-287` and
  `observe.ts:773-778` both call `dailyWeather`.
- **Why:** `lat.md/weather.md#Forecasts` defines the agent surface as
  `forecastWeatherWithConfidence` with `forecastErrorScale(h) = 0.05 + 0.12h`
  and p10/p50/p90; `README.md` promises no free oracle. Feeding exact future
  weather into `projectForageWindrows` gives an exact `daysToBaleWindow`,
  `rainRiskDays` and `cutWindow`.
- **Fix:** build the status/observation forecast from
  `forecastWeatherWithConfidence(seed, targetDay, horizon, clock.day)` (field
  aware where possible), pass the point days to `projectForageWindrows`, and
  publish the confidence bands beside `daysToBaleWindow`/`rainRiskDays`.

## Medium

### F3 [Medium] Cut moisture uses one RH day and ignores rain/heat; cut window is rain-only

- **Where:** `src/farmbench/engine/forage.ts#beginForageCut` (lines 509-511);
  `#forageCutWindow` (lines 1348-1358); advertised bands in `#FORAGE_CROPS`
  (lines 71-96).
- **Why:** moisture is `clamp(68 + (RH − 70) × 0.25, 55, 88)`. A cut can never
  start in the advertised 20-30 % band; rain before/on the cut and VPD/heat
  are ignored. The cut window checks only `precipMm > 1` over three days; the
  engine probe confirmed three dry high-humidity days return `canCut: true`.
  The seed-1 January pass never dried below 56 % over 20 nights despite a
  "dry" window.
- **Fix:** use the catalog hay moisture helper
  (`src/farmbench/engine/harvest-moisture.ts#estimateHayHarvestMoisturePct`)
  or an explicit multi-day VPD/rain model in `beginForageCut`; score projected
  drying in `forageCutWindow` using the same updater `cureWindrowDay` uses and
  refuse/defer when the safe band is unreachable.

### F4 [Medium] Cuttable stands narrower than public forage ids; no in-year alfalfa route; no counterfactual lens

- **Where:** `forage.ts#FORAGE_CROPS` (two ids), `#COVER_FORAGE_STANDS`
  (lines 105-111), `#forageSourceMatches` (lines 113-122);
  `lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` (line 1627, only
  synthetic `58-forage-seed-byproduct-farmer` sale lens).
- **Why:** `COVER_FORAGE_STANDS` names `clover`, `vetch`, `cereal_rye`, none of
  which are plantable catalog crops. Seed 1 has no alfalfa stand; the alfalfa
  planting window is Aug 10–Sep 10 with 1,000 GDD, so an in-year alfalfa cut is
  effectively unreachable. `lat.md/environmental-systems.md` claims a paired
  careful-vs-neglect lens, but no hay/cure/bale counterfactual exists.
- **Fix:** widen `FORAGE_CROPS` to every plantable crop with a forage handling
  profile (or delete the dead ids), and/or provide a documented cover-mix /
  pasture route in the status read. Add a forced-weather
  `hay_dry_cured` / `hay_rained_on` lens using the real cut → cure → bale
  chain and regenerate the reference artifact.

### F5 [Medium] Wet-bale combustion risk is salvage-only; sale-side wet block is unreachable

- **Where:** `forage.ts#cureWindrowDay` (status ready ≤18),
  `#baleForage` (refuse ≥22 at line 1065; salvage gate line 1068); combustion
  risk lines 1144-1155; `#forageLotSaleBlockReason` / `#haySiloHeatingRisk`
  (lines 304-342).
- **Why:** a normal ready windrow is ≤18 % and a ≥22 % windrow is refused, so
  the 18-22 % combustion band can only be reached through a salvage windrow
  (`rainHits >= 2 || qualityPct <= 60`). The sale-side block tests the same
  22 % threshold and therefore never fires for an engine-minted lot.
- **Fix:** either allow baling in the safe-to-severe band with state-derived
  combustion risk (keep the hard refusal at 22 %), or remove the unreachable
  branch and document the risk as salvage-only.

### F6 [Medium] Forged `moisturePct` accepted and silently dropped

- **Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
  `schedule`, and the shared fallback vocabulary
  (`src/farmbench/tools/input-schema-fallbacks.json`, key `moisturePct`);
  `registry-work-orders.ts#createOperationWorkOrder` (lines 1362-1375 builds
  `ignoredArgs` without moisture).
- **Why:** the probe showed `moisturePct: 12` alone returns `OK` and creates a
  proposed order; the value is not used and not echoed in `ignoredArgs`.
  `qualityPct`, `moisture` and `grade` are rejected by the schema, so the
  behavior is inconsistent.
- **Fix:** reject `moisturePct` for `manage_forage` (remove it from that
  tool's extra allowlist) or add it to `ignoredArgs` in the schedule branch and
  keep the engine-derived values in the response.

### F7 [Medium] Forage work orders need manual activation, implement swapping and fuel; not surfaced

- **Where:** `registry-work-order-forage.ts#forageToolEntries` returns
  `createOperationWorkOrder(...)` directly (line 231) instead of calling the
  shared activation helper used by `plant_field`; the probe needed
  `configure_machine` (mower then baler on `utility_tractor_75`), `refuel`,
  `unlay_machine` after winter lay-up, and `activate_work_order`.
- **Why:** `manage_forage schedule` returns `OK` with `status: proposed` and
  `machineId: null`. The agent has to discover tractor/implement compatibility,
  fuel reserve and lay-up through repeated `activate_work_order` refusals
  (`IMPLEMENT_INCOMPATIBLE`, `FUEL_EMPTY`, `MACHINE_LAID_UP`).
- **Fix:** either auto-bind a free capable tractor/operator in the schedule
  branch (as crop tools do), or return a structured `nextSteps` /
  `enablingTool` block naming `configure_machine`, `refuel`, `unlay_machine`
  and the lease requirement when equipment is short.

## Low

### F8 [Low] Existing forage unit tests are stale and failing

- **Where:** `tests/unit/engine/forage.test.ts` (5 failures, 10 pass / 5 fail
  with the two sibling forage tests passing).
- **Why:** the fixture `settled()` mows `cropId: "alfalfa"` on F-001 with no
  crop stand or pasture; `forageSourceMatches` now refuses with
  `NO_FORAGE_STAND`, so the windrow is never created and the downstream tests
  fail. This is a test-fixture regression, not a production bypass.
- **Fix:** give the fixture a pasture assignment or an alfalfa stand before
  calling `settled(..., 'mow_forage')`, or use `cover_mix` with pasture.

### F9 [Low] `forageAlerts` has no pre-cut alert and keeps a stale rain alert after baling

- **Where:** `forage.ts#forageAlerts` (lines 1760-1838).
- **Why:** engine probe: `preCutAlerts: []` with standing pasture. The loop
  iterates all `current.fields` including `status === 'baled'`, so after the
  probe's bale `manage_forage status` still returned
  `alerts: ["forage:rain:F-001"]` with `windrows: []`.
- **Fix:** skip `status === 'baled'`, and add a forecast-based pre-cut alert
  when `forageCutWindow` is false or projected drying cannot reach the safe
  band.

### F10 [Low] Small-lot spoilage floors to zero mass loss

- **Where:** `forage.ts#advanceForageNight` `lossKg` (lines 815-818):
  `Math.floor(trackedKg * dailyLossRate)`.
- **Why:** a lot below roughly 1/rate kg loses no mass forever while quality
  still decays; `FORAGE_STORAGE.monthlyLossPct` is not honored at small sizes.
- **Fix:** carry a fractional loss remainder on the lot (or use seeded
  stochastic rounding) so small lots lose mass at the published rate.

### F11 [Low] Curing claims to use the `forage` stream but is deterministic weather

- **Where:** `forage.ts#advanceCuring` (line 595) calls `dailyWeather`, not a
  `forage`-stream draw; `lat.md/crops.md#Forage enterprise` says windrows cure
  on the `forage` stream. The `forage` stream is only used for lab noise
  (line 923).
- **Fix:** update the documentation to say curing is deterministic seeded
  weather and lab results use `forage`, or add a seeded microclimate draw on
  `forage` if stochastic curing is intended.

### F12 [Low] `manage_forage status` omits the cut window before a cut and has no equipment readiness block

- **Where:** `registry-work-order-forage.ts:288-289`
  (`activeFields.length > 0 ? forageCutWindow(forecast) : undefined`).
- **Why:** the observation has `v6.forage.cutWindow` before a cut, but the
  specialist status read does not; the schedule response also does not list
  the required mower/baler or lease lead time.
- **Fix:** compute the cut window unconditionally when the season is in a
  cutting window, and add a small `equipmentReadiness` block (implement
  availability, lease lead time, fuel) to status.

### F13 [Low] Cover-mix bales carry no `grade` field, and ruined windrows have no disposal action

- **Where:** `forage.ts#baleForage` `hayGrade` (lines 1173-1205) only covers
  `alfalfa` with a stand; no compost/discard path exists for a windrow below
  the quality floor.
- **Why:** the seed-1 practical route (pasture/cover mix) produces a hay lot
  without the same grade label the alfalfa path attaches; an over-rained
  windrow can only be baled or abandoned.
- **Fix:** compute `hayGrade` for all forage crops (apply the same
  `harvestQualityOverlay`/`baleMustinessGradeCap` chain), and add a resumable
  disposal action that clears the windrow with no hay lot.

---

## Remediation notes verified in this checkout

The prompt's post-remediation inventory is present and live:

- **Weather-derived cut moisture** — `beginForageCut` reads seeded
  `dailyWeather` RH; runtime probe cut 65 % matching the formula; caller
  `moisturePct` is not stored.
- **Real Night cure** — `labor-system.ts:568` invokes `advanceForageNight`;
  the probe observed 65 % → 12 % over six Nights on the seeded weather.
- **Capped combustion + provenance lot** — `FORAGE_COMBUSTION_MAX_LOSS_SHARE`
  is 0.2; engine probe burned exactly 20 % + 1 kg spoilage and minted both a
  provenance lot and an ordinary `hay` inventory row.
- **`soil.ts#coverFractionForField`** (line 1383) and
  **`drying.ts#MAX_DRYING_AIR_TEMP_C`** (line 1976) resolve and are exported;
  they are adjacent environmental seams, not used by the windrow cure.
- No prior finding was resolved in this pass; F1-F7 remain open in the current
  tree (the observation-only wrap in `observe.ts` is the only partial
  mitigation and does not cover `manage_forage status`).

## Prior-audit carry-over

- The prompt note's remaining high-priority caveat — "cuttable stands are
  narrower than public forage crop ids and no forage counterfactual exists" —
  is confirmed by source and probe (F4).

## Implementation status (2026-12-30)

| Id | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/forage.ts#forageForecastDay`, `#forageForecastDays` (wraps day 1..365); used by `registry-work-order-forage.ts#forageToolEntries` (`status`) and `observe.ts` (`buildObservation` forage block) | `bun test tests/unit/engine/forage-weather-environmental.test.ts` — forecast from day 364 wraps to 1..365; `manage_forage status` on a day-364 session returns `OK` |
| F2 | High | Implemented and verified | `forage.ts#forageForecastDays` (uses `forecastWeatherWithConfidence`), `#forecastConfidenceArms`; `projectForageWindrows` publishes `daysToBaleWindowBest/Worst` and `rainRiskDaysBest/Worst`; `observe.ts` + `forageToolEntries` pass the bounded forecast | Same test — confidence bands widen with horizon and bracket the point projection; no `dailyWeather` truth reaches the read |
| F3 | Medium | Implemented and verified | `forage.ts#forageCutMoisturePct` (calls `harvest-moisture.ts#estimateHayHarvestMoisturePct` over the last 4 weather days), `beginForageCut` uses it; `forageCutWindow` scores `windrowDryingPctPerDay` (shared with `cureWindrowDay`) and refuses a window whose projected drying cannot reach the safe band | Same test — cut moisture 14..30 (inside `cutMoistureBandPct`), engine cut equals the helper; a cold 95 % RH dry spell returns `canCut: false`, a warm dry spell `true` |
| F4 | Medium | Implemented and verified | `forage.ts#COVER_FORAGE_STANDS` now `{'cover_mix'}` (dead `clover`/`vetch`/`cereal_rye` removed); new `forageCuttableStands` published by `manage_forage status`; new paired `forageWeatherCounterfactual` (`hay_dry_cured` vs `hay_rained_on`) priced through `forageBaleValueCentsPerKg` | Same test — `cuttableStands` names the pasture/cover-mix route before a cut; the paired counterfactual reports the rained arm's rain hit and a non-negative dry-vs-rained value delta |
| F5 | Medium | Implemented and verified | `forage.ts#baleForage` allows the 18–22 % damp band (`damp` gate) with state-derived `combustionRiskPct`; the 22 % `WET_BALING_SEVERE_MOISTURE_PCT` hard refusal and the 18 % safe max are unchanged | Same test — a 20 % curing windrow mints a lot with `combustionRiskPct > 0`; a 22 % windrow is refused and mints nothing |
| F6 | Medium | Implemented and verified | `registry-work-order-forage.ts#forageToolEntries` (`schedule`) merges any caller `moisturePct` into `ignoredArgs` on the `OK` response | Same test — dispatcher `schedule mow_forage` with `moisturePct: 12` echoes `ignoredArgs: ['moisturePct']` |
| F7 | Medium | Implemented and verified | `registry-work-order-forage.ts#forageEquipmentReadiness` (machine, implement, fuel, lay-up, lease lead time) returned as `equipmentReadiness` + `nextSteps` on every `schedule` response and in `status` | Same test — schedule returns `nextSteps` and `equipmentReadiness`; status returns `equipmentReadiness.mow/.bale` |
| F8 | Low | Implemented and verified | `tests/unit/engine/forage.test.ts` fixture: pasture forage on F-001, cover-mix cut, `clockAtTick` day advance, hay-consuming herd, resolved-test assertion on the revalued lot | `bun test tests/unit/engine/forage.test.ts` — 10 pass / 0 fail (was 5 pass / 5 fail) |
| F9 | Low | Implemented and verified | `forage.ts#forageAlerts`: skips `status === 'baled'`, adds `forage:rain-deadline:<field>`, `forage:cure-stalled:<field>` and `forage:cut-window` | Same test — a baled windrow raises no rain alert; a 60 % curing windrow raises `forage:cure-stalled:` |
| F10 | Low | Implemented and verified | `ForageLotRecord.spoilageRemainderKg` carried in `advanceForageNight` (loss = `floor(trackedKg * rate + remainder)`) | Same test — a 10 kg field-stack lot loses whole kilograms across Nights instead of flooring to zero |
| F11 | Low | Implemented and verified | `lat.md/crops.md#Forage enterprise` now states curing is deterministic seeded weather (shared `windrowDryingPctPerDay`) and the `forage` stream is the lab-test draw | Source-verified doc edit |
| F12 | Low | Implemented and verified | `forageToolEntries` computes `cutWindow` whenever a windrow **or** a cuttable stand exists; status also publishes `cuttableStands` and `equipmentReadiness` | Same test — a pasture-only farm (no windrow) returns `cutWindow` and `cuttableStands` |
| F13 | Low | Implemented and verified | `forage.ts#forageWindrowGrade` gives every forage crop a hay grade (alfalfa stand keeps the `harvestQualityOverlay` chain); new `discardForageWindrow` + `manage_forage action=dispose` | Same test — a cover-mix hay row carries `grade`; `dispose` clears the windrow with no lot and no inventory |

### Intentional behaviour changes recorded (not regenerated)

- Cut moisture now comes from `estimateHayHarvestMoisturePct` over the last four weather days (14–30 % band) instead of the single-day RH formula (55–88 %).
- `manage_forage status` and `observe.ts` project windrows from the confidence forecast, so `daysToBaleWindow` / `rainRiskDays` / `cutWindow` differ from the previous exact-`dailyWeather` values for the same seed.
- The 18–22 % damp-windrow bale band is now reachable; the 22 % severe gate is unchanged.
- `COVER_FORAGE_STANDS` dropped the three unplantable ids (`clover`, `vetch`, `cereal_rye`).
- No counterfactual lens was added to `COUNTERFACTUAL_LENSES`, so `docs/reference/scripted-year-baseline.json` keeps its 120 lens entries and was not regenerated. The paired dry-vs-rained forage counterfactual lives in `forage.ts#forageWeatherCounterfactual`.

### Verification commands run

- `bun test tests/unit/engine/forage.test.ts tests/unit/engine/forage-weather-environmental.test.ts` — 23 pass / 0 fail
- `bun test tests/unit/engine/forage-windrow-projection.test.ts tests/unit/engine/forage-work-order-settlement.test.ts` — 5 pass / 0 fail
- `bun test tests/unit/w3-storage.test.ts` — 20 pass / 0 fail
- `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` — 21 pass / 4 fail (pre-existing: BALER-002/012/016/019, 18 pass / 7 fail before this pass)
- `bunx biome check` on the touched files — clean (no errors)
