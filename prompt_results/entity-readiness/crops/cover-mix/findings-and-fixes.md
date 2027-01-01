# Cover-mix findings and fixes

All findings are **source-verified** on 2026-12-29 unless stated. No runtime probe was executed.
Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

---

## F1 — High — Zoned `cover_mix` termination skips the 5,000 ¢/ac soil-service credit and uses a flat N credit

**Evidence (source-verified).**
- `src/farmbench/engine/crop-operations.ts#applyCoverTermination` is the only producer of `postLedgerEntry(..., SOIL_SERVICE_CREDIT_MEMO, ...)`. Its guard `isCoverMix` is derived from `field.cropStand` (whole-field only).
- The standard opening field carries two zones (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`, `attachRealismZonesToField`), and `plant_field` fans out per zone (`src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder`). On termination, `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`case 'terminate_cover'`) calls `terminateZoneCover` only: it writes `priorCropHistory` and returns; no ledger posting, no soil-N write from the zone commit.
- `applyFieldOperationCompletion` still runs for zoned `terminate_cover` (operation is not in `ZONE_COMMITTABLE_OPS`), but `field.cropStand` is `undefined`, so `wholeFieldCover`/`isCoverMix` are false: `zonedCoverTerminationNitrogenKgHa` averages the flat 38 lb/ac credit and the service-credit block is skipped. Zone rotation/weed effects are written per zone only.

**Impact.** In the default opening scenario the headline 5,000 ¢/ac ecological credit is never booked, and the N credit is not biomass-scaled.

**Fix.**
- Move the service-credit + biomass-scaled N posting into a shared helper keyed on the zone's `cropStand` (mirror the `serviceCreditPostedYearIndex` / `withFieldHistoryOncePerCropYear` one-shot watermark), and invoke it from `applyZoneDECommit` `case 'terminate_cover'` for the full field once all target zones are terminated. Alternatively route zoned termination through `applyCoverTermination` with a zone-derived `biomassFraction`.
- Use `coverMixBiomassKgHa(zone.cropStand)` (or the zone's stored biomass) instead of the flat `COVER_MIX_NITROGEN_CREDIT_LB_AC` in `zonedCoverTerminationNitrogenKgHa`.

**Regression scenarios.**
- Positive: zoned field, plant `cover_mix`, advance to biomass, `terminate_crop`; expect `cash` + 5,000 × field.acres once, `other_income` memo present once, soil N credit > 0.
- Negative: terminate a second time / terminate the same field-year; expect no second posting and `serviceCreditPostedYearIndex` unchanged; assert `soilServiceCreditCents(ledger) === 5000 * acres`.

---

## F2 — High — Soil-service credit is not gated by biomass, so a failed/zero-biomass stand still earns 5,000 ¢/ac

**Evidence (source-verified).**
- `applyCoverTermination` (`src/farmbench/engine/crop-operations.ts`) computes `biomassFraction` from `coverMixBiomassKgHa(stand)`, which returns 0 when `stage === 'failed'` (`src/farmbench/engine/phenology.ts#coverMixBiomassKgHa`).
- The service-credit condition is only `isCoverMix && COVER_MIX_SERVICE_CREDIT_CENTS_AC > 0 && !coverCreditAlreadyPosted`. `biomassFraction === 0` still posts the full `COVER_MIX_SERVICE_CREDIT_CENTS_AC * field.acres`.

**Impact.** Winterkill, failed establishment or day-after-planting termination still mints the full 5,000 ¢/ac cash credit and the `serviceCreditCents` score signal; failure paths do not reduce the credit, contradicting the "failure reduces the service credit" requirement.

**Fix.** Gate the credit on `biomassFraction` (e.g. `creditedFraction = clamp01((biomassFraction - floor) / (1 - floor))`, zero on `stage === 'failed'`), or require a minimum `coverMixStageForStand` / biomass threshold before posting. Keep the one-shot watermark.

**Regression scenarios.**
- Positive: healthy biomass ≥ threshold → full 5,000 × acres posted once.
- Negative: force `stage: 'failed'` (or biomass 0) → `terminate_crop` → cash and ledger unchanged, no `SOIL_SERVICE_CREDIT_MEMO`.

---

## F3 — Medium — `plant_intercrop` `cover_mix` companion has no growth curve, no field history, no service credit

**Evidence (source-verified).**
- `src/farmbench/engine/intercropping.ts#plantIntercrop` sets `forageKgHa: (field.forageKgHa ?? 0) + profile.forageKgHa` (6178 kg/ha) immediately at planting (`INTERCROP_PROFILES.cover_mix.forageKgHa = COVER_MIX_FULL_BIOMASS_KG_HA`).
- `terminateIntercrop` applies a flat `profile.nitrogenCreditKgHa` (43 kg/ha), checks only `INTERCROP_MIN_TERMINATION_AGE_DAYS` (30) and writes `residueKgHa`; it does not write a `cover_mix` field-history row and does not post the service credit.

**Impact.** The documented interseed seam never grows biomass, banks N regardless of biomass, and does not feed the +2 % rotation quality / −0.05 weed pressure (which read `fieldHistory` `last === 'cover_mix'`).

**Fix.** Derive companion biomass from age/GDD (stepping `forageKgHa` in the agronomy tick), scale `terminateIntercrop` N by biomass fraction, append a `cover_mix` history record and reuse the service-credit helper with the same one-shot watermark.

**Regression scenarios.**
- Positive: `plant_intercrop companionId=cover_mix`, advance 60 days, `terminate_intercrop`; expect scaled N, history row, credit once.
- Negative: terminate at day 31 with no growth → expect 0/reduced N, no service credit.

---

## F4 — Medium — `plant_field` `interseed` is a no-op and does not require a host crop

**Evidence (source-verified).**
- `src/farmbench/tools/registry-work-order-planting.ts` (around line 756) only rejects `interseed: true` when `crop.planting.interseed_allowed !== true`; the flag is not carried into the work order and no host crop / understory check exists.
- `interseed_allowed` is true only for `cover_mix` across the crop catalog (`src/farmbench/catalog/data/crops/*.json`), verified.

**Impact.** "Interseeding into a cash crop" is not modelled; a caller can set `interseed: true` on an empty field and it behaves identically to a sole-crop planting.

**Fix.** Either rename/remove the no-op flag from the whole-field plant schema, or implement it by requiring a standing host crop and delegating to `plantIntercrop`. Publish the real seam in `get_crop_guide`.

**Regression scenarios.**
- Positive: `plant_field cropId=cover_mix interseed=true` on a field with a standing host → companion created, host untouched.
- Negative: on an empty field → `VALIDATION_ERROR`/`FIELD_OCCUPIED`, no state change.

---

## F5 — Medium — Zoned `cover_mix` is invisible in observation and has no termination alert

**Evidence (source-verified).**
- `src/farmbench/tools/registry/observability.ts#get_field_status` (around line 1168) publishes the `coverMix` block only when `stand?.cropId === 'cover_mix'` from `field.cropStand`. Zoned stands live on `field.zones[].cropStand`; zone rows (around line 562) publish only `zoneId, acres, cropId, stage, yieldPotentialPct` (no biomass, no N-credit potential, no termination window).
- `src/farmbench/engine/observe-alerts.ts` (around line 2328) emits `field:<id>:cover_ready` only for `field.intercrop` (the companion seam); there is no alert for a standing `cover_mix` crop stand.

**Impact.** In the default zoned opening scenario the agent cannot see biomass, N-credit potential, stage (`coverMixStageForStand`) or the spring termination window from `get_field_status`, and receives no alert when the stand is ready to terminate.

**Fix.** Add a zone-level `coverMix` block (biomass from `coverMixBiomassKgHa(zone.cropStand)`, N credit potential, `coverMixStageForStand`) to the `get_field_status` zone row; add a field-level alert when `coverMixStageForStand` enters `spring_regrowth` and `terminationWindow` is open.

**Regression scenarios.**
- Positive: zoned cover_mix field → `get_field_status` includes per-zone biomass + window; observation contains a `cover_ready`-style alert.
- Negative: no cover in zones → no coverMix block, no alert.

---

## F6 — Medium — `cover_mix` has no `WATER_STRESS_KY` entry, so the ET-deficit drought path is neutral

**Evidence (source-verified).**
- `src/farmbench/engine/yield.ts#WATER_STRESS_KY` has no `cover_mix`; `waterStressCropIdFor('cover_mix')` returns `undefined`.
- `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` returns `{ ky: 0, kyStageFallback: true }`; `etWaterQualityCounterfactual` returns `rainfedFactor = legacyWaterQuality` when `wsCrop === undefined`, so the calibrated ET-deficit overlay is bypassed. Only the legacy `waterStress(soil)` channel applies (`1 - waterStress(soil)`).

**Impact.** Drought/ET stress for cover mixes is not priced through the documented Ky relation; the agent-facing Ky diagnostic reports 0, which is misleading for a drought-sensitive establishment.

**Fix.** Add `cover_mix: { overall: <calibrated Ky> }` to `WATER_STRESS_KY` and map `cover_mix` in `waterStressCropIdFor`.

**Regression scenarios.**
- Positive: cover_mix stand under ET deficit → `etWaterQualityFactor < 1`; `waterStressKyDiagnostics` returns `ky > 0`.
- Negative: irrigated counterfactual ≥ rainfed factor; no change for other crops.

---

## F7 — Medium — `plant_field` charges 0 seed cost for `cover_mix` without seed inventory

**Evidence (source-verified).**
- `src/farmbench/engine/crop-valuation.ts#provisionalCropSeedCostCents` prices `annualYieldPerAcre * referencePriceCentsPerUnit * acres * pop * 10%`. For `cover_mix`, `yield_ceiling` and `base_price` are null → 0.
- `resolveSeedInventory` returns `seedInventoryConsumed` only when matching `seed-cover_mix` lots exist; otherwise `seedCostCents = 0`. Meanwhile `plant_intercrop` `cover_mix` charges `4,600 ¢/ac` (`INTERCROP_PROFILES.cover_mix.seedCostCentsPerAcre`). `seed-cover_mix` exists in `catalog/data/products/seed.json` at 95 ¢/lb.

**Impact.** The 70/16/7 blend is free when planted as a crop unless the agent pre-bought seed; inconsistent with the 4,600 ¢/ac companion seam and makes the service credit look more profitable than it is.

**Fix.** Add a published seed cost per acre to `cover_mix.json` (or derive from the seed SKU price × 93 lb/ac) and use it in `provisionalCropSeedCostCents` / planting when no inventory exists.

**Regression scenarios.**
- Positive: `plant_field cropId=cover_mix` with no seed inventory → cash debited by blend cost per acre.
- Negative: with seed inventory → inventory consumed and cash unchanged beyond fees.

---

## F8 — Medium (harness-crash lead) — Zoned harvest lacks the `UNPRICED_CROP` guard for cover mixes

**Evidence (source-verified).**
- `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` never checks `crop.base_price === null`; it only requires `isZoneHarvestReady` (`planHarvestFanout`). The whole-field path does refuse `UNPRICED_CROP` (around line 267).
- On completion, `src/farmbench/engine/crop-zones.ts#harvestZone` throws `UNSELLABLE_CROP` for `stand.cropId === 'cover_mix'`, and `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` rethrows (`zone commit failed ...`). The zone-commit call site in `src/farmbench/engine/scheduler/index.ts` (around line 1182) has no local catch, so the tick can fault.
- A cover_mix stand reaches `mature` at `gdd >= 0.95 * 750` (`STAGE_GDD_FRACTIONS.mature`), reachable in a ≥730-day horizon.

**Fix.** Add a `base_price === null` / `cover_mix` refusal to `createZonedHarvestWorkOrder` (mirror the whole-field `UNPRICED_CROP` gate) and wrap the zone-commit D/E dispatch in the same `failCropSettlement` catch used for whole-field completion.

**Regression scenarios.**
- Positive: zoned mature cover_mix `harvest_field` → `UNPRICED_CROP` (or `USE_TERMINATE_CROP`), no work order.
- Negative: mature zoned cash crop still harvests normally.

---

## F9 — Medium — Residue fate ("returned" vs "removed") is advisory only

**Evidence (source-verified).**
- `src/farmbench/engine/soil.ts#residueFateCreditForBiomass` / `#residueFateNitrogenCreditKgHa` / `#residueFateWeedSeedbankFactor` exist and are threaded through `applyFieldOperationCompletion(..., residueFate?)`.
- No caller passes a non-undefined `residueFate`: the scheduler calls `applyFieldOperationCompletion(next, order, clock, seed, forageQuality)` (5 args); the `terminate_crop` tool has no residue-fate argument and no `bale_straw`-style path produces one for cover biomass.

**Impact.** "Leaving residue on the surface" vs "removing it" cannot change N mineralisation or weed pressure; the prompt's worst-practice branch is not modelled.

**Fix.** Expose `residueFate` on the `terminate_crop` order (`effectData.residueFate`) and thread it into `applyFieldOperationCompletion`; derive it from a bale/straw operation where one exists.

**Regression scenarios.**
- Positive: `terminate_crop residueFate=removed` → N credit 0, weed seedbank factor 1.
- Negative: default/returned → N credit > 0, seedbank × 0.85.

---

## F10 — Low — Fallback constant drift for cover_mix (base temp, legume N credit)

**Evidence (source-verified).**
- `src/farmbench/engine/crop-zones.ts#ZONE_GDD_BASE_C.cover_mix = 5` but catalog `cover_mix.json` `gdd.base_c = 0`; the zone path passes `catalogCrop.gdd.base_c` when the catalog is present, so the 5 is only a catalog-missing fallback.
- `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC.cover_mix = 30` while the catalog `nitrogen_credit_lb_ac = 38`; `intercropping.ts` hard-codes 43 kg/ha (≈38 lb/ac).
- `COVER_MIX_NITROGEN_CREDIT_LB_AC` is read from the catalog in `crop-operations.ts` (good); the zoned path ignores the catalog fraction.

**Fix.** Derive `ZONE_GDD_BASE_C` / `LEGUME_N_CREDIT_LB_AC` from the catalog at module load, or align the literals with `cover_mix.json` (base 0, N credit 38 lb/ac).

**Regression scenarios.**
- Positive: zone GDD accrual matches whole-field for identical weather.
- Negative: catalog missing → fallback matches catalog constants.

---

## F11 — Low — Species population not published in `get_field_status`

**Evidence (source-verified).**
- `src/farmbench/catalog/seed-populations.ts` has three `cover_mix` rows (rye 18,000, crimson_clover 60,000, oilseed_radish 25,000 seeds/lb) and `seedPopulationForCrop` sums to 2,395,000 planted / 1,437,000 final stand (band 1,000,000–5,000,000, accepted). `get_seed_population_guide` publishes only the summed planted/final figures; `get_field_status` publishes `establishmentBlockFor` (populationFactor, emerged/target plants) but no per-species counts.

**Fix.** Add a `components` array (species, rate lb/ac, seeds/lb, seeds/ac) to the `coverMix` block.

**Regression scenarios.**
- Positive: `get_field_status` for a seeded cover_mix returns three component rows.
- Negative: no cover stand → no block.

---

## F12 — Low — `get_crop_guide` publishes the grain stage ladder for cover_mix

**Evidence (source-verified).**
- `src/farmbench/tools/registry/observability.ts#get_crop_guide` `stages` maps `STAGE_GDD_FRACTIONS` (`planted, emergence, vegetative, flowering, grain_fill, mature`) for every crop, including `cover_mix`.
- The actual cover-mix observation stages are `coverMixStageForStand` (`interseeded, emergence, vegetative_biomass, winter_dormancy, spring_regrowth, terminated`).

**Fix.** For `cover_mix`, publish the cover-mix stage bands in the guide instead of the grain ladder.

**Regression scenarios.**
- Positive: `get_crop_guide crop=cover_mix` lists the six cover stages.
- Negative: other crops still list the grain ladder.

---

## F13 — Low — `serviceCreditPostedYearIndex` is written but not validated; cover_mix history stores N credit in `yieldPerAcre`

**Evidence (source-verified).**
- `applyCoverTermination` sets `field.serviceCreditPostedYearIndex = completedClock.yearIndex`; `src/farmbench/engine/state/invariants.ts` has no check on it. The duplicate guard uses `hasHistoryRecordForCropYear(field.fieldHistory, 'cover_mix', year)`.
- `withFieldHistoryOncePerCropYear(rest, 'cover_mix', year, round(38 * biomassFraction))` stores an N-credit lb/ac value in the history's `yieldPerAcre` slot (`src/farmbench/engine/crop-zones.ts#terminateZoneCover` does the same with 38).

**Fix.** Add an invariant that `serviceCreditPostedYearIndex` is a non-negative integer ≤ current year and that a posted year has a matching ledger memo; store the N credit in a dedicated `nitrogenCreditLbAc` history field rather than `yieldPerAcre`.

**Regression scenarios.**
- Positive: posted credit year matches memo and survives rollover.
- Negative: hand-crafted state with a posted year but no memo throws `TypeError` in `assertStateInvariants`.

---

## Resolved leads from the prompt's post-remediation notes

These were re-checked in source and are **not** re-reported as open:

- `waterStressKyDiagnostics` is live in observation/views/tools (`src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, consumed by `observe-alerts.ts`, `observe-views.ts`, `registry/observability.ts`). Caveat: for `cover_mix` it reports ky 0 — see F6.
- `settledLotPriceCents` is the single price authority (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`); no caller price reaches cash for an unpriced crop.
- `harvestToInventory` refuses `cover_crop` handling class / null base price (`UNSELLABLE_CROP`); `harvestZone` likewise refuses `cover_mix`.
- `MULCH_BONUS_CROPS` lives in `timing-curves.ts` and is consumed at harvest.
- The 5,000 ¢/ac service credit has a live ledger producer (`applyCoverTermination`) and a live score read (`soilServiceCreditCents`), and 38 lb/ac N + rotation quality/weed effects are live — but only on the whole-field route (F1/F2).

---

# Implementation status (2026-01-01)

All thirteen findings plus the adjacent stage gaps were implemented and verified with
targeted tests. Nothing is left partial or deferred.

| ID | Severity | Status | Files / symbols changed | Evidence |
| --- | --- | --- | --- | --- |
| F1 | High | **Implemented and verified** | `src/farmbench/engine/crop-operations.ts` (`zonedCoverCreditLbAc`, `zonedCoverTerminationNitrogenKgHa`, `zonedCoverTerminationBiomassFraction`, `applyCoverTermination`), `src/farmbench/engine/crop-zones.ts#terminateZoneCover`, `src/farmbench/engine/crop-zone-commit.ts` (`case 'terminate_cover'` passes the completion `yearIndex`), `src/farmbench/engine/cover-mix-credit.ts#postCoverMixServiceCredit` | `tests/unit/entity-readiness/crops-cover-mix-implementation.test.ts` → "F1 … positive/negative"; `bun test` 200,000 ¢ posted once, soil N rises, second pass never re-posts |
| F2 | High | **Implemented and verified** | `src/farmbench/engine/cover-mix-credit.ts` (`COVER_MIX_SERVICE_CREDIT_MIN_BIOMASS_FRACTION = 0.25`, `coverMixServiceCreditFraction`), `crop-operations.ts#applyCoverTermination` | "F2 … failed stand posts nothing", "thin stand is paid less than a full stand", gate function test |
| F3 | Medium | **Implemented and verified** | `src/farmbench/engine/intercropping.ts` (`plantIntercrop` starts at 0 forage + `FIELD_NOT_TRAFFICABLE`, `terminateIntercrop` writes `cover_mix` history + posts the credit), `src/farmbench/engine/agronomy.ts` (companion growth from thermal time), `src/farmbench/engine/phenology.ts#COVER_MIX_GDD_TO_MATURITY_C_DAYS`, `INTERCROP_PROFILES.cover_mix.seedCostCentsPerAcre = 8_835` | "F3 … termination records history and posts the credit once", "the agronomy tick ramps companion forage from planting" |
| F4 | Medium | **Implemented and verified** | `src/farmbench/tools/registry-work-order-planting.ts` (`interseed` delegates to `plantIntercrop` and refuses without a standing host crop) | "F4 … empty field refuses", "standing host crop plants a companion" |
| F5 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/observability.ts` (per-zone `coverMix` block), `src/farmbench/engine/observe-alerts.ts` (`field:<id>:cover_terminate_ready`) | "F5 … zone row publishes coverMix", "observation emits a cover termination alert" |
| F6 | Medium | **Implemented and verified** | `src/farmbench/engine/yield.ts` (`WATER_STRESS_KY.cover_mix = { overall: 0.9 }`, `waterStressCropIdFor('cover_mix')`) | "F6 … resolves to its own Ky band" |
| F7 | Medium | **Implemented and verified** | `src/farmbench/catalog/data/crops/cover_mix.json#seed_cost_cents_ac = 8835`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/engine/crop-valuation.ts#provisionalCropSeedCostCents` (`publishedSeedCostCentsPerAcre`), 4 call sites in `registry-work-order-planting.ts` | "F7 … catalog seed_cost_cents_ac drives the provisional seed cost" (8835 × 40 = 353,400 ¢) |
| F8 | Medium | **Implemented and verified** | `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (`UNPRICED_CROP` up front). The scheduler `failCropSettlement` catch for `applyZoneDECommit` was already in the tree and is unchanged | "F8 … a mature zoned cover returns UNPRICED_CROP", state unchanged |
| F9 | Medium | **Implemented and verified** | `src/farmbench/tools/registry-work-orders.ts#residueFateArg`, `src/farmbench/tools/registry/field-work.ts` (`terminate_crop` input schema), `src/farmbench/engine/scheduler/work-orders.ts` (`effectData.residueFate`), `crop-operations.ts#applyFieldOperationCompletion` | "F9 … residueFate=removed forfeits the nitrogen credit", "the tool carries residueFate onto the work order" |
| F10 | Low | **Implemented and verified** | `src/farmbench/engine/crop-zones.ts`: `ZONE_GDD_BASE_C.cover_mix: 5 → 0`, `LEGUME_N_CREDIT_LB_AC.cover_mix: 30 → 38`, `terminateZoneCover` default now the catalog credit | "F10 … base temp 0 and 38 lb/ac legume credit" |
| F11 | Low | **Implemented and verified** | `src/farmbench/catalog/seed-populations.ts#seedBlendComponentsForCrop`, `src/farmbench/tools/registry/observability.ts` (`components` in both coverMix blocks) | "F11 … publishes the three blend components" |
| F12 | Low | **Implemented and verified** | `src/farmbench/tools/registry/observability.ts` (`stages` + `bulletin.stages` cover ladder) | "F12 … publishes the cover stage ladder" |
| F13 | Low | **Implemented and verified** | `src/farmbench/engine/field-history.ts` (`FieldHistoryRecord.nitrogenCreditLbAc`), `src/farmbench/engine/state/field-state.ts#FieldHistoryEntry`, `src/farmbench/engine/state/realism-contracts.ts` (zone history), `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | "F13 … a posted year without a ledger memo is rejected", "the posted year with a matching memo passes", "an unsellable cover lot in inventory is rejected" |
| X1 | Medium | **Implemented and verified** | `src/farmbench/engine/intercropping.ts#plantIntercrop` (`FIELD_NOT_TRAFFICABLE`) | same as F3 |
| X2 | Low | **Implemented and verified** | `crop-zones.ts#terminateZoneCover` yearIndex + `crop-zone-commit.ts` passing it | same as F1 |
| X3 | Low | **Implemented and verified** | `invariants-extra.ts` (no `cover_mix`/`cover_crop` inventory lot) | F13 third test |

## Intentional behaviour changes

- The service credit is now **biomass-gated and proportional**: zero below a 0.25 biomass
  fraction (including a failed stand) and scaling linearly to the full 5,000 ¢/ac at full
  biomass. A "full credit at any biomass" is gone.
- A companion crop now starts as **seed (0 kg/ha forage)** and grows from the field's
  thermal time; termination N is scaled against that standing biomass. Tests that
  assumed an instant full-forage companion were updated to grow the stand.
- The zoned cover-mix history row stores the nitrogen credit in `nitrogenCreditLbAc`
  instead of the grain `yieldPerAcre` slot and keys the year to the termination year.
- `INTERCROP_PROFILES.cover_mix.seedCostCentsPerAcre` moved from 4,600 to 8,835 ¢/ac to
  match the catalog `seed_cost_cents_ac` / 95 ¢/lb `seed-cover_mix` SKU.
- `terminate_crop` gained an optional `residueFate: 'returned' | 'removed'` argument, and
  `removed` zeroes the cover nitrogen credit.

## Reference artifacts affected (not regenerated, per instructions)

- `docs/reference/tools/field-work*.json` — `terminate_crop` now publishes a typed
  `inputSchema` (`residueFate`). A `bun run docs:tools` regeneration is needed to refresh
  the committed tool reference; the drift test only checks tool count/coverage, so it
  stays green.
- No golden or reference-year artifact depends on cover-mix biomass/credit constants.

## Pre-existing (not caused by this work)

- `tests/unit/tools/wave-c-regenerative.test.ts` "no-till residue and compaction settle
  without a till pass" fails with `[advanced systems] field F-002 gridRef is invalid`.
- `tests/unit/entity-readiness/crops-oats.test.ts` OAT-01/OAT-05/OAT-06 fail on
  straw-lot, aeration and `FROST_RISK` paths unrelated to cover mix.
- `tests/unit/engine/agent-readiness-v2-crossfile.test.ts` SP-4 pork curing fails.
- `bunx tsc` on the touched files is clean; biome reports only pre-existing warnings.
