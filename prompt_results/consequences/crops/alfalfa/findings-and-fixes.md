# Findings and fixes — alfalfa

Re-derived 2026-12-29 from current `src/`. Evidence class `source-verified`
unless marked. No runtime probe was executed.

## Resolved since prior audit

The prior `prompt_results/consequences/crops/alfalfa/` pack (2026-12-28) carried
F-01 through F-18. Re-verified against the current tree:

| Prior id | Prior finding | Current status |
|---|---|---|
| F-01 | No winterkill mechanic for alfalfa | **Still open** — no `winterKill`/`winterkill` symbol, state or caller in `src/`; only bee/predator comments |
| F-02 | `alfalfaEstablishmentFactor` compares run-day against Jan-day 250 | **Still open** — `crop-completion.ts:1068` still passes `completedClock.day` |
| F-03 | `alfalfaStandAgeFactor` 0.65 floor unreachable | **Still open** — `standLifeYears: 4` still hardcoded in `crop-completion.ts:1174`; max age 4 → 0.76 |
| F-04 | No stand thinning / cutting pressure; cut months 5/6/8/9 not gated | **Still open** — `harvestWindowBlock` still only handles `date_range`; no thinning state |
| F-05 | Two unreconciled cut models (forage one-cut vs harvest repeat-cut) | **Still open** — `forageCutBlockReason` still refuses a second cut per crop-year; `harvest_field` still resets GDD and increments `cutIndex` |
| F-06 | Forage bale yield ignores stand potential/age/catalog ceiling | **Still open** — `beginForageCut` still uses `FORAGE_CROPS.alfalfa.yieldKgHa = 6000` |
| F-07 | `haySiloHeatingRisk` unreachable/redundant in `forageLotSaleBlockReason` | **Still open** — the `moisture >= 22` clause precedes and subsumes `haySiloHeatingRisk` (which requires `> 22`) |
| F-08 | Zoned harvest drops rain damage (`rainDamagePct: 0`) | **Still open** — `crop-zone-commit.ts:532` and `:1397` still pass 0 |
| F-09 | `forageGradeAfterRain` has no production caller | **Still open** — 1 occurrence (declaration only) |
| F-10 | Named hay buyers and contract/fallback gate do not exist | **Still open** — `sell_forage` has no buyer id; `lotQualityPricingInputs` still uses `lot.productId` (`hay`), so `CONTRACT_FALLBACK_FACTOR` is skipped |
| F-11 | Hay price authority drifts from catalog alfalfa spot | **Still open** — `forage.ts:1090` `const basePrice = 18` vs catalog 15,000¢/t = 15¢/kg |
| F-12 | Harvest path mis-grades hay moisture against 15.5% grain ceiling | **Still open** — `grainMoistureBandsForCrop` filters grain/oilseed; alfalfa hay falls back to 15.5% |
| F-13 | Zoned alfalfa misses establishment factor; `zoneStandPlanterParity` dead | **Still open** — 1 occurrence (declaration only); `plantZone` does not call `alfalfaEstablishmentFactor` |
| F-14 | `advanceStandDayWithClimate` has no production caller | **Still open** — 1 occurrence (declaration only) |
| F-15 | `manage_pasture` hay lots bypass forage grade/moisture | **Still open** — `field-work.ts manage_pasture` cut still mints a `hay` lot without `storageQuality`/grade |
| F-16 | `harvest_field use:'forage'` makes forage price factor opt-in | **Still open** — `crop-completion-harvest.ts:1519` still sets `forageUse: effectData.use === 'forage'` |
| F-17 | `perennialStandValueCents` ignores `alfalfaStandAgeFactor` | **Still open** — `crop-valuation.ts:70` still values by remaining life only |
| F-18 | `premium_alfalfa` programme unreachable | **Still open** — no caller stamps `programmeId: 'premium_alfalfa'`; `sell_forage` does not read it |

No prior finding is resolved in the current tree. Three new findings (F-19,
F-20, F-21) were added below.

## Findings (severity ranked)

### Critical

_None._ Every reachable chain that exists is bounded and posts once; the gaps
are missing or mis-authored consequences, not value-minting or crash defects.

### High

#### F-01 — No winterkill mechanic for alfalfa
- **Evidence**: source-verified. `rg -i winterkill` finds only bee/predator
  comments. No `winterKill` state, notice, alert or function exists. The only
  stand-kill path is `evaluateCropKillGates` (`engine/crop-kill-gates.ts`) using
  `FROST_CROP_HARDINESS_C.alfalfa = -8` and `frostKillFactor` slope 2.2 for
  non-winter-wheat, so kill needs ≈ −10.2 °C and `stage !== 'mature'`.
- **Impact**: gates 1, 2, 3 (winterkill scenario), 5 (multi-year decline) and 10
  cannot be exercised as named.
- **Fix**: add a Night stand-injury pass in `engine/agronomy.ts` (or
  `engine/crop-completion.ts#advanceCropStandTick`) keyed on
  `plantingYear < year` and persisted late-seeding state: stamp
  `standInjuryPct` on `CropStand`, scale `yieldPotentialPerAcre` and
  `cumulativeQuality`, and emit a `WINTERKILL` notice with `enablingTool:
  'terminate_crop'`. Surface it in `forageAlerts` and `get_field_status`.
- **Regressions**: positive — a late-seeded stand exposed to a cold winter loses
  yield/quality and the count persists to the next season; negative — a
  well-timed stand in a mild winter is unchanged.

#### F-02 — `alfalfaEstablishmentFactor` compares run-day against Jan-day 250
- **Evidence**: source-verified. `crop-completion.ts:1068` passes
  `plantingDay: completedClock.day` (crop-year run day; day 1 = Mar 1). The
  function compares `input.plantingDay > 250`; the published
  `FINAL_PLANTING_DAYS.alfalfa = 250` is Jan DOY. Run day 250 ≈ Nov 5, so the
  late-establishment haircut starts ~60 days late; the real final-planting date
  (Jan 250) is run day ≈ 191.
- **Impact**: a stand seeded after Sep 10 and before Nov 5 escapes the
  establishment `lateFactor` while `plantingDateYieldFactor` and the insurance
  void already apply.
- **Fix**: convert in the caller with `janDayOfYearFromRunDay(completedClock.day)`
  before calling `alfalfaEstablishmentFactor`, or rename the parameter
  `plantingJanDay` and pass the Jan day.
- **Regressions**: positive — planting Oct 1 lowers `yieldPotentialPerAcre`;
  negative — planting Aug 20 leaves it at 1.

#### F-03 — `alfalfaStandAgeFactor` 0.65 floor is unreachable
- **Evidence**: source-verified. `standLifeYears = 4` (hardcoded at
  `crop-completion.ts:1174` and in `crop-zones.ts`); `advanceFieldCrop` removes
  the stand at day-365 Night when `yearIndex - plantingYear + 1 >= 4`. Max age
  = 4 → `1 - 3×0.08 = 0.76`; the 0.65 floor needs age ≥ 5.375. `alfalfa.json`
  publishes no `stand_life_years`.
- **Impact**: the prompt's "decay to the 0.65 floor" is unattainable; the stand
  vanishes instead.
- **Fix**: publish `stand_life_years` (≥ 6) on `alfalfa.json` and read it in
  `createCropStand` / `zoneValuationFor`, or clamp the floor to 0.76 and update
  the docs.
- **Regressions**: positive — age 6 stand reads 0.65 and persists; negative —
  age 4 stand reads 0.76.

#### F-04 — No stand thinning or cutting-pressure state; cut-month window not gated
- **Evidence**: source-verified. Cutting never mutates stand density;
  `alfalfaStandAgeFactor` reads only `plantingYear`. `harvestWindowBlock`
  (`tools/harvest-gates.ts:59`) gates only `harvest.kind === 'date_range'`;
  `alfalfa.json#harvest.kind` is `'months'` with `[5,6,8,9]` and is never read.
  `forageCutBlockReason` checks crop-year, not month.
- **Impact**: "cut in months 5,6,8,9" and "stand thinning by repeated cutting"
  are not consequences.
- **Fix**: add a `harvest.kind === 'months'` branch to `harvestWindowBlock` for
  both `harvest_field` and `manage_forage`, and persist `standThinningPct` on
  `CropStand` from out-of-window cuts/over-grazing, multiplied into
  `forageStandYieldFraction` and `alfalfaStandAgeFactor`.
- **Regressions**: positive — cutting in July raises thinning and lowers the
  next cut; negative — cutting in May/June leaves thinning at 0.

#### F-05 — Two unreconciled cut models (one-cut seam vs. repeat-cut harvest)
- **Evidence**: source-verified. `forageCutBlockReason` refuses a second cut in
  the same crop-year; `harvest_field` on a perennial stand resets
  `stage:'planted'`, `gddAccrued:0`, `cumulativeQuality:1` and increments
  `cutIndex`, re-arming each 1,000 GDD.
- **Impact**: the 4-cut plan holds only on `harvest_field`; `manage_forage`
  documents a single annual hay cut.
- **Fix**: add a `cutIndex` to `forage.fields` and allow a second mow once
  `gddAccrued` reaches 1,000 again, or document the one-cut seam as the intended
  annual haymaking model.
- **Regressions**: positive — a second 1,000-GDD mow is allowed; negative — a
  same-day repeat mow is refused (`NO_FORAGE_STAND`).

#### F-06 — Forage bale yield ignores stand potential, age and catalog ceiling
- **Evidence**: source-verified. `beginForageCut` sets `cutYieldKgHa =
  FORAGE_CROPS.alfalfa.yieldKgHa (6000) × (gddAccrued/gddTarget) ×
  plantingFitness`; it ignores `stand.yieldPotentialPerAcre`,
  `stand.cumulativeQuality` and `alfalfaStandAgeFactor`, and uses the profile
  6,000 kg/ha rather than the catalog 6 t/ac ceiling ×
  `typical_final_stand_fraction`.
- **Impact**: a poor, late-seeded or aged stand still mows the full 6,000 kg/ha;
  stand decline reduces grade only.
- **Fix**: pass `stand` into `forageStandYieldFraction` and multiply by
  `alfalfaStandAgeFactor(age)`, capped by `stand.yieldPotentialPerAcre ×
  acresToHectares` and the catalog ceiling.
- **Regressions**: positive — an age-4 stand yields less than an age-1 stand;
  negative — an age-1 stand at full potential is unchanged.

#### F-07 — `haySiloHeatingRisk` is redundant in `forageLotSaleBlockReason`
- **Evidence**: source-verified. `forageLotSaleBlockReason` checks
  `lot.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (22) before
  `haySiloHeatingRisk`, which itself requires `moisturePct > 22` and
  `siloHeatingRisk(moisture, 25, hours)` (`> 20`, `> 20`, `> 24`). The third
  clause can never decide. `SILO_HEATING_EVENT_PROPOSAL` is not wired.
- **Impact**: the holding-hour hazard never adds a refusal; the severe gate is
  purely a fixed 22% threshold.
- **Fix**: gate the sale on `haySiloHeatingRisk` with its own lower moisture
  threshold (e.g. 18% + holding hours), or delete the redundant branch and
  document the 22% gate as the sole refusal.
- **Regressions**: positive — a 19% bale held >24 h at 25 °C is refused;
  negative — a 19% bale sold the same day is not.

#### F-08 — Zoned harvest drops rain damage (`rainDamagePct: 0`)
- **Evidence**: source-verified. `crop-zone-commit.ts` passes `rainDamagePct: 0`
  to `harvestQualityOverlay` at both zone-quality branches; the whole-field path
  derives it from the 4-day precipitation sum.
- **Impact**: under `realism_v1` a zoned rain-damaged alfalfa cut keeps the
  unrained grade.
- **Fix**: pass the same 4-day `rainDamagePct` derivation into the zone commit
  (share a helper with `crop-completion-harvest.ts`).
- **Regressions**: positive — zoned rain-damaged cut grades `sample`; negative —
  dry zoned cut grades `US No. 1`.

#### F-10 — Named hay buyers and contract/fallback gate do not exist
- **Evidence**: source-verified. `sell_forage` accepts no buyer arg; `hay` is not
  in the grain receiving channels. `CONTRACT_DISCOUNTED_CROPS` includes
  `alfalfa`, but `lotQualityPricingInputs` uses `lot.productId` (`'hay'`), so
  `contractSaleMode('hay', …)` returns `'contract'` and the 0.8 fallback is
  skipped. `premium_alfalfa` in `SPECIALTY_PROGRAMME_TERMS` is unreachable from
  hay.
- **Impact**: the prompt's buyer matrix (`processor`, `feed_mill`,
  `coop_contract`) is not exercisable; no buyer-specific refusal exists.
- **Fix**: add a `buyerId` to `sell_forage` with at least `processor`,
  `feed_mill` and `coop_contract` gates (grade/moisture thresholds and refusal
  codes), and resolve the contract crop from `storageQuality.cropId` so the
  alfalfa fallback and `premium_alfalfa` apply to hay.
- **Regressions**: positive — a `sample` hay lot is refused by `processor` and
  discounted by `feed_mill`; negative — a US No. 1 lot is paid by all three.

### Medium

#### F-09 — `forageGradeAfterRain` has no production caller
- **Evidence**: source-verified. One occurrence in `src/` (declaration at
  `engine/harvest.ts:618`); exercised only by tests. Rain grade loss in
  production comes from `harvestQualityOverlay`.
- **Impact**: a helper without a live caller is not an implemented consequence.
- **Fix**: delete it or route `baleForage`'s rain grade through it.
- **Regressions**: positive — a rained US No. 1 bale grades US No. 2; negative —
  a dry bale stays US No. 1.

#### F-11 — Hay price authority drifts from catalog alfalfa spot
- **Evidence**: source-verified. `forage.ts#baleForage` has `const basePrice = 18`
  (the feed-catalog `hay` 18¢/kg); `alfalfa.json#base_price` is 15,000¢/t = 15¢/kg.
- **Impact**: ~20% higher hay price than the paired alfalfa authority; payout
  differs by harvest channel.
- **Fix**: single-source the bale value from the catalog (or a documented
  baled-hay authority) and record the provenance drift in `alfalfa.json`.
- **Regressions**: positive — bale value equals the documented authority;
  negative — a caller cannot raise the hay quote.

#### F-12 — Harvest path mis-grades hay moisture against the 15.5% grain ceiling
- **Evidence**: source-verified. `harvestGradeForCrop` receives
  `grainMoistureBandsForCrop(alfalfa).gradeCeilingPct`; that helper filters
  `handling_class` to grain/oilseed, finds no profile for `alfalfa` (hay) and
  returns the 15.5 default. `harvestGrade` then emits `high moisture` above 15.5%.
  The catalog safe-storage band for hay is 15–18%.
- **Impact**: a legitimate 15.6–18% hay harvest is graded `high moisture` (12%
  haircut) through `worstGrade`.
- **Fix**: branch on the catalog `safe_storage_moisture_pct.max` for a `hay`
  profile (18) instead of the grain default.
- **Regressions**: positive — 17% hay harvest is US No. 1 or US No. 2; negative —
  23% still downgrades.

#### F-13 — Zoned alfalfa misses `alfalfaEstablishmentFactor`; `zoneStandPlanterParity` has no caller
- **Evidence**: source-verified. `alfalfaEstablishmentFactor` is called only from
  `crop-completion.ts:1068`; `plantZone` uses `plantingDateYieldFactor` only.
  `zoneStandPlanterParity` has one occurrence (its declaration) and no caller.
- **Impact**: zoned and whole-field alfalfa establishment diverge; the parity
  helper is dead.
- **Fix**: apply the establishment factor in `plantZone` and wire
  `zoneStandPlanterParity` into a plant/zone validation assertion (or remove it).
- **Regressions**: positive — whole-field and zoned alfalfa share the same
  establishment penalty; negative — legacy annual crops unchanged.

#### F-14 — `advanceStandDayWithClimate` has no production caller
- **Evidence**: source-verified. One occurrence in `src/` (declaration at
  `phenology.ts:1263`); used only by `tests/unit/engine/phenology.test.ts`.
- **Impact**: dead export; the live path is `advanceCropStandTick`.
- **Fix**: delete it or route the agronomy tick through it.
- **Regressions**: covered by the existing phenology tests.

#### F-15 — `manage_pasture` hay lots bypass forage grade/moisture truth
- **Evidence**: source-verified. `field-work.ts` `manage_pasture action=cut`
  mints a `hay` lot with value from `price × maturityFactor` and no grade,
  moisture or `forage` record; `sell_forage` accepts it and `effectiveGradeForLot`
  defaults to `US No. 1`.
- **Impact**: a pasture hay lot can be sold at face value without the grade or
  combustion state the forage seam owns.
- **Fix**: route the pasture cut through `beginForageCut` or stamp the same
  `storageQuality.moisturePct`/grade.
- **Regressions**: positive — pasture hay carries a moisture/grade; negative —
  the current pasture cut value unchanged.

#### F-19 — No alfalfa seeding-deadline or soil-temperature alert
- **Evidence**: source-verified. `observe-alerts.ts` publishes a soil-temperature
  / final-planting alert only for canola (`soilTemperatureGate('canola', …)` at
  ~line 1782). No alfalfa alert names the Aug 10–Sep 10 window or
  `FINAL_PLANTING_DAYS.alfalfa = 250`. `get_crop_guide` publishes the catalog
  window but only on request.
- **Impact**: gate 6's "earliest actionable alert for seeding deadline and soil
  temperature" is not met for alfalfa.
- **Fix**: add an `alfalfa` seeding-window alert in `observe-alerts.ts` driven
  by `PLANTING_SLOPES.alfalfa.minSoilTempC`, the catalog window and
  `FINAL_PLANTING_DAYS.alfalfa`, with `enablingTool: 'plant_field'` and the
  run-day deadline.
- **Regressions**: positive — near the window the alert names the crop, day and
  tool; negative — a stand already planted emits no alert.

#### F-20 — No bale re-conditioning / drying recovery tool
- **Evidence**: source-verified. No tool exists to dry, aerate or re-condition a
  baled hay lot; the only recovery is `sell_forage` or the shared waste duty.
- **Impact**: gate 7's "re-condition bales" recovery path is unavailable; a
  wet bale either burns or is sold/refused at a loss.
- **Fix**: add a bounded `manage_forage` re-condition action (e.g.
  `operation='recondition'`) that charges a real cost per bale/kg and reduces
  `moisturePct` toward the safe band once, without clearing the grade loss.
- **Regressions**: positive — a 20% bale is re-conditioned once at cost and can
  then sell; negative — a second re-condition on the same lot is refused.

#### F-21 — Donation outlet does not consume the unsafe-forage refusal
- **Evidence**: source-verified. `registry/community.ts` `donate` checks
  `lotConsumptionBlock` and `lotSettlementGuard` but never
  `isUnsafeForageLot`/`forageLotSaleBlockReason`; only `sell_forage` reads the
  wet-bale refusal. `lotSettlementGuard` does not include unsafe forage.
- **Impact**: a wet/unsaleable hay lot can be donated instead of paying the
  disposal duty; no cash is minted, so severity is Medium.
- **Fix**: add an unsafe-forage check to `lotSettlementGuard` (or to the
  donation precondition chain) so every consumption outlet refuses the same lot.
- **Regressions**: positive — an unsaleable hay lot is refused at donation;
  negative — a sound hay lot donates normally.

### Low

#### F-16 — `harvest_field use:'forage'` makes the forage price factor opt-in
- **Evidence**: source-verified. `harvestToInventory` computes
  `foragePriceFactor` only when `input.forageUse === true`
  (`crop-completion-harvest.ts:1519`); `forageMaturityFeedFactor` applies
  regardless.
- **Impact**: a late/rained alfalfa harvest can avoid the 0.75×–1.08× timing and
  rain price factor by omitting `use:'forage'`.
- **Fix**: derive `forageUse` from `crop.id === 'alfalfa'` in
  `crop-completion-harvest.ts` instead of a caller argument.
- **Regressions**: positive — late alfalfa harvest always takes delay pricing;
  negative — non-forage crops unchanged.

#### F-17 — `perennialStandValueCents` ignores `alfalfaStandAgeFactor`
- **Evidence**: source-verified. `crop-valuation.ts:70` values by `remainingLife`
  and `cumulativeQuality` only.
- **Impact**: NAV declines via remaining life, not via the age factor; the
  prompt's "stand value loss via the age factor" is not what the code does.
- **Fix**: multiply `annualNetReturnPerAcre` by
  `alfalfaStandAgeFactor(currentYearIndex - plantingYear + 1)`, or update the
  prompt expectation.
- **Regressions**: positive — age-4 stand marks lower than age-1; negative —
  annual crops unchanged.

#### F-18 — `premium_alfalfa` programme is unreachable
- **Evidence**: source-verified. `SPECIALTY_PROGRAMME_TERMS` defines
  `premium_alfalfa` but no caller stamps `field.specialtyIdentity.programmeId`
  from the forage loop and `sell_forage` does not read it.
- **Fix**: allow `enroll_specialty`/contract to set `programmeId` on the field
  and carry it to the lot at bale/sale.
- **Regressions**: positive — a conforming US No. 1 hay lot earns the premium;
  negative — a `sample` lot earns nothing.

## Regression scenario map (prompt N1–N7, P1–P3)

| Id | Finding(s) exercised | Test shape |
|---|---|---|
| N1 | F-01, F-02, F-19 | late seed, cold fall, assert injury/penalty persists |
| N2 | F-04, F-06 | omit one mature harvest, assert stand consequence next year |
| N3 | F-08, F-09, F-16 | late cut + rain windrow → grade/price drop |
| N4 | F-07, F-20 | wet bale → combustion + refusal + paid re-condition |
| N5 | F-03, F-04 | repeat cuts → age factor, thinning and stand value fall |
| N6 | F-03, F-05 | rollover with sample lot → no healing |
| N7 | F-18, F-20 | re-seed + re-condition → bounded, paid once |
| P1 | F-02, F-19 | on-time seed → better establishment than late |
| P2 | F-11, F-12 | cut on window + 14–16% bale → higher grade, real cost |
| P3 | F-07, F-21 | divert rain-damaged lot → one disposal posting, no donation bypass |
