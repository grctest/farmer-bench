# Findings and fixes - bee foraging weather

Re-audit of the apiary lens after remediation. Static audit only: **no runtime
probe, test run or 365-day season simulation was executed**. Evidence labels:
**source-verified** (read in current `src/`/catalogs), **committed-artifact**
(shipped JSON/MD), **historical** (prior report or prompt note, never used to
establish current status). The previous folder report used `M1`-`M3`/`L1`-`L2`;
the indexed generation used `F32-01`-`F32-07`; both are dispositioned below.

## Resolved since the previous audit

- **F32-01 - bloom calendar used flat Jan-based 30-day months.** **Resolved.**
  `bees.ts#apiaryBloomActive` and `observe-views.ts#projectApiaryBlocks` now
  convert through `bees.ts#calendarMonthDayToRunDay` ->
  `core/calendar.ts#runDayFromCalendarDate` on the March-start crop year
  (real month lengths), and `fieldNectarWindow` uses the same conversion.
- **The live `canonicalPollinationFactor` path (prompt post-remediation note).**
  **Resolved as a wiring claim.** `agronomy.ts` (flowering stage),
  `crop-completion-harvest.ts#harvestPollinationValueFactor` and
  `observe-views.ts` all call `agronomy-field-weather.ts#canonicalPollinationFactor`.
  The weather inputs are still not the same at both gates - see BEE-04.

## Partially resolved

- **L1 - per-colony nectar flow not published before harvest.** `honeyKg` and an
  extraction quote are now published per colony by `get_apiary_quality`
  (`foundation.ts#apiaryQuality`) and `manage_bees action=inspect`; the day's
  nectar flow / projected gain is still absent. See BEE-02.
- **Stage 2 - weather-exposed baseline not shown beside siting.** `place` and
  `reposition` now return `geographyBasis` and `get_apiary_quality` publishes it
  per colony, but the effective `placementFactor` is still absent from
  `get_apiary_quality`. See BEE-01/BEE-14.
- **Stage 5 - contract efficacy not reported per colony-day.** The field
  pollination projection now publishes the last realized factor and
  `shortfallPct` (`observe-alerts.ts#fieldDecisionProjection`), but not per
  colony-day. See BEE-25.
- **Stage 6 - harvest has no partial-lot readout.** The harvest *result* now
  returns `unharvestedKg`, extraction/storage capacities, `capacityBound` and
  `capacityNote`; a pre-harvest capacity preview is still missing. See
  BEE-24.
- **The "foraging counterfactual" (prompt post-remediation note).** Present in
  `lifecycle-drivers-environmental.ts` and the committed baseline, but it is a
  synthetic lot-value patch, not a weather-driven run. See BEE-21.

## Disposition of every earlier finding

| Earlier item | Source generation | Disposition | Now tracked as |
|---|---|---|---|
| F32-01 bloom calendar flat months | indexed | Resolved | - |
| F32-02 two foraging models | indexed | Still present (now three curves) | BEE-03 |
| F32-03 harvest pollination non-regime/non-field weather | indexed | Still present | BEE-04 |
| F32-04 honey grade not weather-driven | indexed | Still present (narrowed: storage/smoke weather does reach grade) | BEE-05 |
| F32-05 `pollinationForageWeather` dead | indexed | Still present | BEE-03 |
| F32-06 apiary tick hard-codes drought severities | indexed | Still present | BEE-17 |
| F32-07 stale temperature-band comment (38 vs 35) | indexed | Still present | BEE-18 |
| M1 dead pollination helper | folder | Still present | BEE-03 |
| M2 two forage-weather curves | folder | Still present | BEE-03 |
| M3 honey grade not weather-driven | folder | Still present (narrowed) | BEE-05 |
| L1 no per-colony nectar flow | folder | Partially resolved | BEE-02 |
| L2 `forageWeatherFactor` defaults 25 C | folder | Still present | BEE-23 |
| Stage 1 - forage index not per hive | folder | Still present | BEE-01 |
| Stage 1/3 - no flyable-days-ahead calendar | folder | Still present | BEE-02 |
| Stage 2 - siting baseline not shown | folder | Partially resolved | BEE-01/BEE-14 |
| Stage 2 - move stress not quoted before move | folder | Still present | BEE-10 |
| Stage 3 - no honeydew/wildflower flight threshold | folder | Still present | BEE-15 |
| Stage 5 - contract efficacy not per colony-day | folder | Partially resolved | BEE-25 |
| Stage 6 - no partial-lot harvest readout | folder | Partially resolved | BEE-24 |

Tally: **1 resolved, 4 partially resolved, 14 still present** out of 19 prior
items (12 indexed/folder findings with three cross-generation duplicates, plus
seven stage-doc gaps).

---

# Open findings

## Critical

None. No finding blocks a run outright or corrupts state irrecoverably; the
highest is BEE-01 (untrustworthy forage readouts).

## High

### BEE-01. The published forage index is not the settlement forage index

- **Status:** new (absorbs the stage-1 Low "forage index not per hive").
- **Evidence (source-verified):**
  - `tools/livestock/registry-livestock-bees.ts#manageBeesCore` calls
    `apiaryObservationProjection(entry, state)`. In
    `apiary-quality.ts#apiaryProjectionContext`, weather is accepted only when
    the second argument carries `tMaxC`; `FarmState` does not, so
    `#apiaryObservationProjection` builds `forageIndex` from
    `tMaxC: 10, tMinC: 0` (apiary-quality.ts 1278-1289). Its result is bounded
    to ~0.14 when bloom is active and ~0.042 otherwise, on every day.
  - `observe-views.ts#projectApiaryBlocks` uses real `weatherView` but
    `blooming: apiaryBloomActive(clock.day)` (calendar only) and computes one
    `nectarWindow` from `cutFields[0] ?? state.fields[0]` for every colony
    (observe-views.ts 4330-4345, 4386, 4429-4442). The settlement tick
    (`bees.ts#createApiarySystem` 1246-1289) uses each colony's seam field
    bloom, a wildflower-gap multiplier and a drought severity of its own.
  - `foundation.ts#apiaryQuality` (the `get_apiary_quality` handler) uses real
    weather and calendar bloom but omits `smokeIndex` (foundation.ts 831-838,
    791), while the tick includes smoke (bees.ts 1281-1289).
- **Impact:** an agent reading `manage_bees action=inspect` gets a permanently
  poor forage number; `get_observation` and `get_apiary_quality` disagree with
  each other and with the honey actually accrued. Flight-day decisions - the
  core of this lens - rest on three non-authoritative numbers.
- **Fix:** add one shared `forageReadoutFor(state, entry)` in `apiary-quality.ts`
  that takes real `weatherForStateRead` weather, the entry's seam-field bloom
  (calendar only when unseamed), work-window smoke and the shared drought
  authority; call it from all three sites. Never fabricate weather defaults:
  return `null`/an explicit unavailable reason when weather is unavailable.

## Medium

### BEE-02. No flyable/grounded state, per-gate breakdown or forward forage window

- **Status:** still present (stage 1/3 gap; L1 residual).
- **Evidence (source-verified):** `get_apiary_quality`, the `get_observation`
  apiary rows and `manage_bees action=forage_report` publish a single 0..1 index
  (the observation also carries raw weather); there is no deciding gate,
  threshold comparison or multi-day forage outlook (`bees.ts#manageBeesForage`,
  `foundation.ts#apiaryQuality`). `bees.ts#apiaryAlerts` covers bloom calendar,
  water, health, mites, smoke, siting, queen, feed ETA, withdrawal, dearth and
  split - never rain/wind/temperature flight closure. `weather.ts#forecastWeather`
  exists but no apiary path converts a forecast to forage.
- **Impact:** the agent cannot tell why a day is poor or plan around the next
  flyable window, even though the thresholds are published in
  `lat.md/enterprise-economics.md`.
- **Fix:** publish `grounded`, `decidingGate` and per-gate `value`/`limit` from
  a shared breakdown, and evaluate it over the 7-day forecast band in
  `get_apiary_quality` (and an apiary alert when the window closes).

### BEE-03. Three forage-weather models, and the prompt-cited helper is dead

- **Status:** still present (F32-02, M2, F32-05, M1).
- **Evidence (source-verified):**
  - `apiary-quality.ts#forageIndex`: temperature bands 12/18-32/35 C, wind
    -0.12/m/s after 4, rain 0 at 5 mm, frost x0.7, plus bloom/smoke/drought.
  - `bees.ts#forageWeatherFactor`: mean-temperature curve 0.25-1 with **no
    upper heat limit**, rain -0.75 at 20 mm, wind -0.6 over 3-12 m/s, no
    frost/bloom/smoke/drought.
  - `agronomy.ts#pollinationForageGrade` is a private copy of the second
    formula (agronomy.ts 368-380), reached only by
    `#resolvePollinationForageWeather`/`#pollinationForageWeather`, which have
    no production caller (grep: tests and one e2e comment only). The live path
    is `canonicalPollinationFactor` -> `forageWeatherFactor`.
- **Impact:** the same weather day is priced differently for honey and
  pollination; a dead curve looks authoritative and is pinned by tests.
- **Fix:** keep one curve or document the two intents; delete
  `pollinationForageWeather`/`resolvePollinationForageWeather`/
  `pollinationForageGrade` (or delegate them to `canonicalPollinationFactor`);
  add a cross-check test that honey and pollination agree on identical weather.

### BEE-04. Harvest pollination reads different weather from the flowering gate

- **Status:** still present (F32-03).
- **Evidence (source-verified):** the flowering-stage factor at
  `agronomy.ts` 1403-1411 receives `localWeather` from
  `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (field microclimate +
  climate regime). Harvest uses `dailyWeather(seed, day)` in
  `crop-completion-harvest.ts` 1322-1330 and `crop-zone-commit.ts` 377 - no
  regime, no field microclimate. `lat.md/weather.md` line 43 claims both gates
  use "the same effective hive count and field weather".
- **Impact:** realized service at harvest can differ from the service recorded
  at flowering; the documentation overstates parity.
- **Fix:** pass field-resolved, regime-aware weather into
  `harvestPollinationValueFactor` at both harvest call sites, or narrow the
  documented claim to hive count only.

### BEE-05. Honey grade does not respond to foraging weather

- **Status:** still present, narrowed (F32-04, M3).
- **Evidence (source-verified):** `apiary-quality.ts#honeyGrade` reads
  moisture, purity, crystallisation, residue and smoke - nothing from the
  season's forage/nectar. `bees-winter-storage.ts#settleApiaryWinterAndStorage`
  does feed ambient humidity/temperature into storage moisture and
  `advanceHoneyStorage`, so *storage/smoke* weather reaches grade; the forage
  index does not.
- **Impact:** a rain-out or heat-sterilised nectar season cuts quantity only;
  the grade leg is insensitive to the lens.
- **Fix:** carry a forage-derived attribute (nectar quality or floral-source
  diversity) into moisture/purity at harvest, or document explicitly that
  grade is storage-and-smoke only.

### BEE-06. Settlement multipliers are applied twice to honey gain

- **Status:** new.
- **Evidence (source-verified):**
  - `bees.ts#createApiarySystem` multiplies `nectarFlow` by
    `(1 - sitingHazard)` (1298-1302) and also passes
    `forageWeather: forageWeather * (1 - sitingHazard)` (1325) into
    `updateColony`, which multiplies it again (410-439). Honey gain carries
    `(1 - sitingHazard)^2`, while `valueCents` (1550-1556) and the alert text
    ("costing N% of honey") apply it once.
  - `bloomMultiplier` enters nectar flow (1298-1302) while `forageIndex` also
    applies a bloom factor (1 vs `FORAGE_DEARTH_FLOOR` 0.3,
    apiary-quality.ts 484). A dearth field therefore gets ~0.09 of bloom
    nectar, not the documented 0.3 floor.
- **Impact:** hazardous siting is over-punished (~2x for small hazards) and
  dearth approaches a total outage.
- **Fix:** pass raw flight weather to `updateColony` and apply `sitingHazard`
  once in the nectar formula; choose one owner for the bloom factor.

### BEE-07. Storage defaults are persisted as measurements, and the storage clock starts on day 1

- **Status:** new.
- **Evidence (source-verified):**
  `bees-winter-storage.ts#settleApiaryWinterAndStorage` returns
  `honeyMoisturePct`/`honeyFloralPurityPct` computed from ambient humidity and
  bloom when absent (119-123); `bees.ts#createApiarySystem` writes them back
  every tick (1544-1548), so after the first tick they are never recomputed.
  `advanceHoneyStorage` increments `storageDays` every night regardless of
  honey present (apiary-quality.ts 353-387), resetting only on day 1.
  Readout defaults also disagree: observation/alerts use `tempC ?? 20`
  (`observe.ts` 613-621, `observe-alerts.ts#apiaryStorageAlerts` 2740-2747)
  while settlement/harvest use 15 (`bees-winter-storage.ts` 109,
  `registry-apiary-harvest.ts` 257).
- **Impact:** a colony established in a dry week keeps that moisture forever;
  later humid weather cannot change its grade. Empty early months still age
  later honey, and the same lot reads differently in different tools.
- **Fix:** persist only measured values (or a `basis: default|measured` flag),
  reset `storageDays` on harvest/zero honey, and use one default table.

### BEE-08. Smoke mitigation is applied twice per paid action

- **Status:** new.
- **Evidence (source-verified):** `manageBeesCleanStorage` subtracts
  `SMOKE_TAINT_MITIGATION_PCT` from `smokeTaintPct` and sets
  `smokeTaintMitigationPct` (registry-livestock-bees-actions.ts 1501-1510); the
  next `settleApiaryWinterAndStorage` subtracts the field again
  (bees-winter-storage.ts 90-93) before `bees.ts` clears it (1538-1540).
- **Impact:** one 1,200 c action removes 50 points, not the published 25.
- **Fix:** apply mitigation in exactly one place - either the tool records the
  field for the tick, or the tool applies it and never persists the field.

### BEE-09. `manage_bees action=storage` charges cash on every call without a once-key

- **Status:** new.
- **Evidence (source-verified):** `manageBeesStorage` computes
  `honeyStorageEconomics(state)` and, when `storageCostCents > 0`, calls
  `postLedgerEntry` with no once-key on every invocation
  (registry-livestock-bees-storage.ts 55-91). `weeksCarried` comes from
  persisted `storageDays`, unchanged within a tick, so two calls in one phase
  post the same cost twice.
- **Impact:** polling a readout drains cash.
- **Fix:** make the action advisory, or post under
  `honey-carryover:${yearIndex}:${weekIndex}` and report the already-posted
  amount.

### BEE-10. Hive moves are priced from caller input, and a negative distance is a harness fault

- **Status:** new (also the stage-2 Low "move stress not quoted before move").
- **Evidence (source-verified):** `manageBeesPlace` (152-158) and
  `manageBeesReposition` (1301-1305) pass
  `numberArg(input, 'labourRateCentsPerHour', 1800)` into `repositionCost`,
  which clamps only at zero - so `labourRateCentsPerHour: 0` makes a move free.
  `manageBeesReposition` also passes raw `numberArg(input, 'distanceKm', 1)`;
  a negative finite value makes `repositionCost` throw `RangeError`, which
  `tool-codes.ts#classifyToolError` maps to `HARNESS_ERROR` with
  `harness: true` (recorded against the attempt).
- **Impact:** caller-controlled settlement economics plus a caller-triggerable
  harness failure.
- **Fix:** price moves from state (loaded wage/owner rate, like
  `apiaryExtractionLabour`) and reject negative/non-finite `distanceKm` with
  `VALIDATION_ERROR` before calling `repositionCost`.

### BEE-11. The split recovery gate can never fire

- **Status:** new.
- **Evidence (source-verified):** `apiary-gates.ts#splitGate` blocks on
  `entry.lastSplitTick > ticks` (119-120), but `lastSplitTick` is only declared
  in a module augmentation (line 18) and is never written anywhere in `src/`
  (grep: two occurrences, both in apiary-gates.ts). `splitRecoveryUntilTick`
  (132-137) has no caller, and `manageBeesSplit` stamps neither colony.
- **Impact:** an agent can split the same colony repeatedly in one phase while
  supplies last; the advertised recovery window is inert.
- **Fix:** stamp `lastSplitTick: splitRecoveryUntilTick(...)` on parent and
  daughter in `manageBeesSplit`, and publish the blocker with a date.

### BEE-12. Buyer-standing derivation over-credits and overwrites colony penalties

- **Status:** new.
- **Evidence (source-verified):**
  `specialty-contracts.ts#derivedApiaryBuyerStanding` counts every `settled`
  contract as `deliveredContracts` (140-142), including booking-only
  settlements with `pollinationDelivered: false`; `missedContracts` requires
  `status === 'accepted'`, which settlement clears. `bees.ts#createApiarySystem`
  calls `withDerivedApiaryStanding` every phase (1905), overwriting each
  colony's `buyerStanding`. The forced-treatment standing hit is written to
  `buyerStanding` and to a non-schema seam field `forcedTreatmentPenalty`
  (registry-livestock-bees-actions.ts 751-762) that nothing reads.
- **Impact:** failing a contract still raises standing; a treatment penalty
  vanishes next tick unless a residue flag persists.
- **Fix:** count only `settled && pollinationDelivered === true` as delivered,
  derive misses from `endDay < day`, and persist treatment penalties where the
  derivation reads them.

### BEE-13. The bumper-honey oversupply discount never reaches a lot

- **Status:** new.
- **Evidence (source-verified):** `bees.ts#resolveHoneyOversupply` computes
  `discountCents`; `specialty-contracts.ts#honeyOversupplyDiscountForSale`
  reads `lot.honeyOversupplyDiscountCents` at sale
  (markets-specialty.ts 1383), but the only writer
  `withHoneyOversupplyOnLot` has no production caller (grep: definition and
  re-export only). `lat.md/livestock.md` line 51 says bumper honey is
  discounted at `HONEY_OVERSUPPLY_DISCOUNT_SHARE`.
- **Impact:** over-cap honey sells at full price; the discount half is
  advisory while the storage-cost half is charged (BEE-09).
- **Fix:** stamp the oversupply terms on the harvested lot in
  `harvestApiaryHoney`, or remove the discount fields and the doc claim.

### BEE-14. `BLOOM_CROPS` and `CROP_POLLINATION` disagree

- **Status:** new (same family as bloom-calendar F33-05).
- **Evidence (source-verified):** `apiary-quality.ts#BLOOM_CROPS` is canola,
  sunflower, pumpkin, potato, alfalfa, cover_mix; `bees.ts#CROP_POLLINATION`
  also pays for soybean, apple, almond, buckwheat, cucumber, melon, berry,
  dry_bean, sugar_beet, cut_flowers and sunflower_flowers. `manageBeesPlace`
  and `manageBeesReposition` derive the geography bloom distance from
  `BLOOM_CROPS` only (registry-livestock-bees-actions.ts 183-190, 1273-1279),
  and `bloomBonusForField` uses it too.
- **Impact:** a hive placed for soybean/apple pollination is scored as 3 km from
  bloom (geography x0.6) and fed dearth rations.
- **Fix:** derive one bloom-crop set (catalog `pollination_effect` or the union)
  and use it in both places.

### BEE-15. Unseamed colonies ignore the wildflower calendar and the dearth floor

- **Status:** new (same family as bloom-calendar F33-04).
- **Evidence (source-verified):** `bees.ts#createApiarySystem` sets
  `blooming = inNectarSeason` and `bloomMultiplier = 1` when the colony has no
  `apiarySeams.fieldId` (1246-1272); the wildflower-gap factor and
  `bloomBonusForField` dearth apply only to seamed colonies.
  `apiaryBloomActive` is not consulted for the others.
- **Impact:** an unlinked colony forages at full nectar all season while a
  colony on a real but between-bloom field is punished - the opposite of the
  placement incentive.
- **Fix:** apply the calendar and a dearth multiplier to unseamed colonies too,
  or require a seam for nectar and say so.

### BEE-16. The `manage_bees` surface hides most actions, and the honey sell aliases dead-end

- **Status:** new.
- **Evidence (source-verified):** the registered description
  (tools/livestock/apiary.ts 50-51) advertises inspect/establish/place/split/
  feed/treat/requeen/harvest/clean_storage/grade/contracts, while the router
  also accepts water, reposition, dispose_colony, sell_hive, extraction,
  storage, forage_report, standing, plan_move and stand_upkeep
  (registry-livestock-bees.ts 208-274; registry-apiary-upkeep.ts 158-256,
  328-450). The fallback schema has no action enum.
  `manage_bees action=sell_honey|sell|trade` passes the hold check and then
  falls through to `VALIDATION_ERROR` (apiary.ts 28-37). On an apiary-only farm
  (no herds), `sell_product` - the only working honey sale - is hidden by
  `LIVESTOCK_ONLY_TOOLS` (tools/registry.ts 1041-1077), although dispatch does
  not enforce that availability list.
- **Impact:** the agent cannot discover the water/reposition/storage/stand-plan
  verbs from the tool surface, may waste rounds on a dead sell action, and the
  advertised surface can lose its only honey outlet.
- **Fix:** publish the action enum and an index in the description, route
  `sell_honey` to the real sale or reject with `enablingTool: sell_product`,
  and admit `sell_product` when `hasDomain(state,'apiary')`.

## Low

### BEE-17. The apiary tick re-derives drought severity instead of the shared authority

- **Status:** still present (F32-06).
- **Evidence (source-verified):** `bees.ts#createApiarySystem` hard-codes 0.8
  for an active drought event, 0.6 for a drought climate regime and a dry-streak
  formula (1111-1121). `water-rights.ts#droughtSeverityForState` is the
  published authority and `events.ts#droughtActiveForState` includes the regime;
  `foundation.ts#apiaryQuality` and `observe-views.ts` use the shared pair, so a
  regime-only drought is severity 0 in the readout but 0.6 in the tick.
- **Fix:** call the shared pair in the tick.

### BEE-18. Band constants and their meanings drift

- **Status:** still present (F32-07) plus new details.
- **Evidence (source-verified):**
  `apiary-quality.ts#FORAGE_OPTIMAL_MAX_TEMP_C`'s comment says "must stay below
  FORAGE_MAX_BLOOM_TEMP_C (38 C)" while the value is 35;
  `catalog/data/realism/husbandry.json` `apiary_forage_max_bloom_temp_c` is 38
  and is never cross-checked. `FORAGE_MIN_BLOOM_TEMP_C` is not a minimum - the
  temperature score is 0.2 below 12 C. The optimal lower bound 18 is an
  unnamed literal. `if (blooming && precipMm > 5) return 0` is redundant because
  `rainScore` is already 0 at 5 mm.
- **Impact:** 35 vs 38 is ambiguous to an agent, and "minimum" overstates the
  gate.
- **Fix:** pick one maximum and derive the catalog entry and comment from it;
  add `FORAGE_OPTIMAL_MIN_TEMP_C = 18`; rename the minimum to a band edge or
  make it a hard zero; delete the redundant branch.

### BEE-19. Dead or duplicate apiary symbols and fields

- **Status:** new.
- **Evidence (source-verified):**
  `apiary-quality.ts#HIVE_SITE_CONSTRAINTS`/`HiveSiteConstraint` duplicate
  `foundation-seams.ts#HIVE_SITE_KINDS`/`HiveSiteKind` and have no consumer;
  `ApiaryState.lastWaterActionId/lastWaterYearIndex/lastWaterDay`
  (bees.ts 321-323) are never read or written;
  `surplusHoneyRevenueCentsPerHive` is re-exported but used only by a unit
  test; `assessHiveSiting` returns `allowed: true` in every branch and its
  `colonyHealthPerDay` doc says per-tick while the tick divides by 4.
- **Fix:** delete or wire them, and make `allowed` reflect the hazard (or drop
  it).

### BEE-20. `lat.md` contradicts source on apiary behaviour

- **Status:** new.
- **Evidence (source-verified):** `lat.md/tool-domains.md` line 77 says
  "`extraction` with `quantityKg` mutates the lot", but `manageBeesExtraction`
  returns `advisoryOnly: true, mintsLot: false` with unchanged state
  (registry-livestock-bees-actions.ts 1435-1472). `lat.md/tool-plumbing.md`
  line 41 says carryover storage defaults to 650 c/lb;
  `honeyStorageEconomics` uses `CALIBRATED_APIARY.localPriceCentsPerLb = 500`.
  `lat.md/weather.md` line 43's same-weather claim is BEE-04.
- **Fix:** correct the sentences, or change the code if the docs are the
  intent.

### BEE-21. The "foraging" counterfactual is a synthetic invalid honey lot, not a weather run

- **Status:** partially resolved - the lens exists.
- **Evidence (committed-artifact):**
  `lifecycle-drivers-environmental.ts` registers `bee-foraging-weather-farmer`
  as `lotLens(..., 'honey')`; `lotLens` -> `lotTransform` inserts `CF-LOT`
  with `productId 'honey'` (no such catalog product - the id is
  `honey_extracted`) and `unit: 'bu'` (honey sells in lb), patching grade and
  value. `docs/reference/scripted-year-baseline.json` records
  `deltaCents: 70000` = 100,000 - 30,000, exactly the patch difference; every
  apiary lens shares the same careful hash.
- **Impact:** the lens proves a NAV bookkeeping delta, not that weather-gated
  foraging is consequential.
- **Fix:** use `honey_extracted`/`lb` and drive the control arm through a real
  weather or forage-index patch, or rename it a grade counterfactual.

### BEE-22. A wrapped nectar season is counted but never in season

- **Status:** new (latent; shipped catalog is 60-240).
- **Evidence (source-verified):** `createApiarySystem` computes
  `nectarSeasonDays` for `end < start` wraparound (1056-1060), but
  `inNectarSeason = day >= start && day <= end` (1079-1081) is false all year
  for a wrapped season; `pollinationOffers` refuses a wrapped season.
- **Fix:** one `inNectarSeason(day, start, end)` helper shared with the
  winter-phase math.

### BEE-23. `forageWeatherFactor` defaults missing temperature to 25 C

- **Status:** still present (L2).
- **Evidence (source-verified):** `bees.ts#forageWeatherFactor` line 733
  `const tMin = weather.tMinC ?? 25`. The production caller
  `canonicalPollinationFactor` always supplies a number (non-finite coerced to
  0), so the default is reachable only from direct/legacy callers and tests.
- **Fix:** require temperature for object inputs, or use a documented neutral
  default with a flag.

### BEE-24. Harvest still has no pre-harvest capacity preview

- **Status:** partially resolved (stage-6 Low).
- **Evidence (source-verified):** `harvestApiaryHoney` now returns
  `extractionCapacityKg`, `storageCapacityKg`, `capacityBound`,
  `unharvestedKg` and `capacityNote` (registry-apiary-harvest.ts 405-428), but
  `manage_bees action=extraction` quotes only labour and honey kg
  (registry-livestock-bees-actions.ts 1435-1472), and neither it nor
  `get_apiary_quality` publishes a capacity meter before the one-per-day
  harvest is committed (grade is published per colony, capacity is not).
- **Fix:** have the extraction quote call `harvestCapacity` and return the same
  capacity fields the harvest ticket will.

### BEE-25. Pollination contract efficacy is retrospective and field-level only

- **Status:** partially resolved (stage-5 Low).
- **Evidence (source-verified):** `observe-alerts.ts#fieldDecisionProjection`
  publishes the last `qualityHistory.pollinationFactor` and `shortfallPct` per
  field (4051-4065), but contract service is not reported per colony-day and
  the settlement in `bees.ts` recomputes forage at the contract end rather than
  publishing the daily weather that priced it (`deliveryBasis` is a summary
  string).
- **Fix:** persist the per-day forage factor used by each contract (or a
  bounded daily series) and publish it with the settlement basis.
