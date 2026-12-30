# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence classes: `source-verified` (tree + identifiers), `runtime-probed`
(fixed-seed seed-1 bun probes, no live model provider).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/grazing.ts#RUMINANT_COLD_UPLIFT` | yes | yes | yes | 4 |
| `src/farmbench/engine/grazing.ts#MONOGASTRIC_COLD_UPLIFT` | yes | yes | yes | 4 |
| `src/farmbench/engine/grazing.ts#winterRationForHousing` | yes | yes | yes | 9 |
| `src/farmbench/engine/grazing.ts#WINTER_BEDDING_MULTIPLIER` | yes | yes | yes | 2 (definition + `winterRationForHousing`) |
| `src/farmbench/engine/livestock-depth.ts#coldStressIndex` | yes | yes | yes | 11 |
| `src/farmbench/engine/livestock-depth.ts#stressIsDangerous` | yes | yes | yes | 11 |
| `src/farmbench/engine/livestock-depth.ts#COLD_DANGER_WINDCHILL_C` | yes | yes | yes | 9 |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` | yes | yes | yes | 8 |
| `src/farmbench/engine/livestock-reserves.ts#dailyMortality` | yes | yes | yes | 17 |
| `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` | yes | yes | yes | 19 |
| `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-ration.ts#shelterThermalRelief` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock.ts#updateLivestock` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-nutrition.ts#consumeStoredForage` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 24 |
| `src/farmbench/engine/observe-views.ts#herdClimateProjection` | yes | yes | yes | 4 |
| `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/field-work.ts#get_winter_ration` | yes | yes | n/a (tool entry) | 1 |
| `src/farmbench/tools/registry/foundation.ts` (herd thermal block) | yes | yes | yes | 1 |

## Source files cited

- `src/farmbench/engine/grazing.ts`
- `src/farmbench/engine/livestock-depth.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/livestock-tick-helpers.ts`
- `src/farmbench/engine/livestock-reserves.ts`
- `src/farmbench/engine/livestock-ration.ts`
- `src/farmbench/engine/livestock-husbandry.ts`
- `src/farmbench/engine/livestock.ts`
- `src/farmbench/engine/livestock-nutrition.ts`
- `src/farmbench/engine/forage.ts`
- `src/farmbench/engine/housing.ts`
- `src/farmbench/engine/water-operations.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/housing.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`

## lat.md references

| Reference | Resolved | Used for |
|---|---|---|
| `lat.md/livestock-systems.md#Nutrition and growth` | yes | rations, winter top-up, feed conversion |
| `lat.md/livestock-systems.md#Housing and grazing` | yes | housing/grazing seams |
| `lat.md/community-welfare.md#Housing and pasture` | yes | housing guide, shelter, capacity |
| `lat.md/nutrient-herd-detail.md#Reserves and mortality` | yes | cold/wind-chill bands, reserve alerts |
| `lat.md/weather.md#Daily weather` | yes | daily weather, wind, freezing days |
| `lat.md/weather.md#Forecasts` | yes | forecast band / horizon |
| `lat.md/tool-domains.md#Registry groups` | yes | tool group surface |
| `lat.md/tool-catalog.md#Herds and apiary` | yes | tool coverage (missing `get_winter_ration`) |
| root `README.md` | yes | scoring, 365-day run framing |

## Runtime probes

All probes used fixed seed `'1'`, `createRun({ seed: '1' })` and either the
public dispatcher (`createSession` + `invokeTool`) or the exact
`createLivestockSystem` tick used by the standard run. No live model provider
was invoked. Probe scripts were run from `/tmp/cold-probes/*.ts`.

| Probe | Result |
|---|---|
| Seed-1 weather sweep, days 1–365 | 123 freezing days total; 99 in days 246–365; 24 freezing days before day 246; 48 dangerous wind-chill days (all winter) |
| `winterRationForHousing` beef, day 350, tMin −5 | hay 13.44, silage 8.96, bedding 0.75 kg/head/day (vs 12/8/0.5 at +5 °C) |
| `winterRationForHousing` beef, day 100 (pasture season), tMin −5 | hay 0, silage 0, `winterActive: false` |
| `winterRationForHousing` swine/layer/broiler, winter −5 | hay 0, silage 0 (monogastric uplift not represented) |
| `coldStressIndex` / `stressIsDangerous` | (−6.3, 11.9) → −16, danger; (−1.3, 11.1) → −9, no danger; (−10, 12) → −21, danger |
| `get_winter_ration` at seed-1 day 276, beef, no heater | `waterHeated: false`, `frozenWaterFraction: 0.75`, `iceBreakingHoursPerDay: 1` |
| `get_observation` at day 276 (560 kg feed, 10 beef) | herd `nutrition.feedDaysRemaining: 9.6`; true winter cover 2.5 d; `windChillC: −16`, `coldDanger: true`; no H-002 alert; `frozenFraction: 0` |
| `get_herd_status` at day 276, same state | `reserves.feedDaysRemaining: 4`, `waterDaysRemaining: 1`, alerts: `water frozen`; `thermal.coldThreshold: −12`, `shelterKind: open` |
| Winter tick, 10 beef, 10 t hay + 10 t silage + heater + barn, 4 ticks | fed correctly (56 kg/tick) yet health 99.06 after 4 ticks (should stay 100) |
| `updateLivestock` direct: 56 kg reserve vs 56.00000000000001 kg need | health 100 → 97.5 (`starved`); 56.5 kg reserve → 100 |
| 120-day winter slice, 10 beef, 10 t hay + 10 t silage, barn, heater, abundant water | end head 0 (first loss day 257), health 0; hay used 3,009 kg, silage 5,404 kg |
| 120-day winter slice, no stock, barn, heater, abundant water | end head 0 (first loss day 249) |
| 120-day winter slice, no feed vs no heater | outcomes indistinguishable once the F-01 starvation path fires |
| Shelter relief, day 276, open vs barn | thermal health penalty 0.49 vs 0.005 per tick (1.96 vs 0.02/day); thermal mortality 0.000245 vs 0.0000025/day |
| Bedding draw, 70 head (60 layer + 10 beef), day 276 | 14 kg straw-bedding per tick; 0.75 kg/head/day |
| `dailyMortality` pure helper | feed 0 → rate 0.0202 (feed); feed 1 → 0.0002 |
| `reserveCoverageDays(560, 224)` | 2.5 days (matches winter ration) |
| `get_winter_ration` published input schema | shared fallback bag; no `herdId`, `shelterKind`, `silageQuality`, `waterHeated`; has `herd_id`, `shelter_kind`, `tMinC` |
| Direct `import .../grazing.ts` before facade | `ReferenceError: Cannot access 'PASTURE_GROWTH_START_DAY' before initialization` (module-init cycle via `forage.ts`) |

## Summary

- Prompt anchors checked: 4; missing: 0; zero-caller: 0.
- Source symbols checked: 21; all present.
- lat.md references resolved: 9/9.
- Runtime findings: 1 critical, 2 high, 4 medium, 2 low (see
  [findings-and-fixes.md](findings-and-fixes.md)).
- Not executed: full 1,460-tick provider/dispatcher year and a live model run
  (provider use is out of scope without operator authorisation).

---

## Implementation verification (2026-12-30)

All fixes were re-checked with targeted tests only (no full suite, no golden
regeneration). Commands were run from the repo root.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/livestock.test.ts` | 10 pass / 0 fail (includes F-01 tolerance regression) |
| `bun test tests/unit/engine/winter-cold-readiness.test.ts` | 4 pass / 0 fail (new F-01/F-02/F-03/F-04/F-06 tests) |
| `bun test tests/unit/engine/housing-grazing.test.ts -t "winter"` | 4 pass / 0 fail (explicit water heating + winter dairy top-up) |
| `bun test tests/unit/engine/w6-livestock-environment.test.ts` | 11 pass / 0 fail |
| `bun test tests/unit/engine/tier0-season-crash-fixes.test.ts -t "stored forage|winter top-up"` | 2 pass / 0 fail (whole-kg inventory safe integers + ration notice) |
| `bun test tests/unit/engine/drought-pasture-failure-livestock-farmer.test.ts -t "drought water need"` | 1 pass / 0 fail (per-herd reserve alert read) |
| `bun test tests/unit/entity-readiness/equipment-fuel-tank-and-water-system.test.ts -t "ice breaking"` | 1 pass / 0 fail (F-08 ice-breaking billed from winter-ration hours) |
| `bun -e "import .../grazing.ts"` (winterRationForHousing probe) | OK — 13.44 hay, 8.96 silage, 0.75 bedding, 12% uplift (F-09 cycle broken) |
| Direct `buildObservation` probe, day 350, beef, 560 kg feed | `herd:cold_window:H-COLD:350`; `frozenFraction: 0.75`; `feedDaysRemaining: 2.5`; `shelterKind: "barn"`; `dailyFeedNeedKgPerDay: 22.4` |
| Direct `get_winter_ration` probe, day 350, layer | `coldUpliftPct: 20`, `baselineFeedKgPerHeadDay: 0.11`, `upliftedFeedKgPerHeadDay: 0.132`; `housing`/`shelterKind` conflict → `VALIDATION_ERROR` |
| Direct `get_herd_status` probe, day 350, 60 layers | `feedDaysRemaining: 70.7` at 0.132 kg/head/day; `frozenWaterFraction: 0.75` |

### Pre-existing failures not caused by these changes

- `tests/unit/engine/housing-grazing.test.ts` acceptance gate "combined pair NAV
  reconciles through the real NAV function" fails on untouched caveats (NAV
  additivity), not livestock cold.
- Two `tests/unit/engine/tier0-season-crash-fixes.test.ts` night-loop tests time
  out at 5 s in this environment.

### Intentional behavior changes to record (no golden regeneration)

- `winterRationForHousing` no longer treats `housing: 'confined'` as heated;
  callers must pass `waterHeated: true` (the live tick and tool do).
- Thermal health penalties are spread across the four daily ticks (`/4`); the
  thermal mortality leg is no longer divided by 4 on Night.
- Bedding is skipped for `housing: 'range'` herds.
- The wind-chill mortality leg is doubled (0.001/degree, cap 0.02).
