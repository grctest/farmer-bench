# Findings and fixes — layer hen (`layer`)

All findings are `source-verified` from current `/workspace/farmer-bench/src` and catalog data. No runtime probe was executed. Severity: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state, material agent friction; Low = localised schema/document/helper drift.

| ID | Severity | Title |
|---|---|---|
| LH-01 | High | Range egg premium 1.12 is test-fixture-only; live sale has no range term |
| LH-02 | High | Purchased/opening layer flocks have no age clock; 400-day spent-hen cull unreachable by age |
| LH-03 | High | Buy-side 1,500-head cap bypassed whenever a housing is named |
| LH-04 | High | HPAI 6.2-mile control zone / auto depopulation / indemnity flag unwired |
| LH-05 | High | Spent-hen price inconsistent across outlets (25% cull curve vs 150¢/head processor) |
| LH-06 | Medium | Seasonal `layerFeedIndex` is fixture/test-only, not an economic lever |
| LH-07 | Medium | Heat intake/ration effects gated behind `herdUnderManagement`; no herd heat-window alert |
| LH-08 | Medium | Stale-bedding health debit suppressed when reserves are full; layers excluded from winter bedding path |
| LH-09 | Medium | Egg/spent-hen grades not persisted state-derived on lots; species egg-chore counter is advisory |
| LH-10 | Medium | No same-tick dedupe for care tasks; `husbandry_task water` credits free water per call; feed credit needs lotId |
| LH-11 | Medium | (merged into LH-10) — see LH-10 |
| LH-12 | Medium | HPAI standstill length and severity are caller-controlled |
| LH-13 | Low | Growth/lifespan constant drift (1.8 vs 2.0 kg; 540 vs 126 d); `survivorsAfterDays` has no live caller |
| LH-14 | Low | "60 starter" is catalog text, not an enforced constant |
| LH-15 | Low | Observation `beddingDry` uses ≤2 days vs 7-day staling threshold |
| LH-16 | Low | Registering a bought flock into the layer program drops egg multiplier 1.0 → 0.96 |

> LH-10 and LH-11 are tracked as one defect; the README counts them as 7 Medium findings by ID plus a merged alias. The substantive Medium items are LH-06, LH-07, LH-08, LH-09, LH-10, LH-12 (6) plus LH-11 as its dedupe facet. Counts in README: Medium 7 (IDs LH-06–LH-12 inclusive, with LH-11 folded into LH-10 for the fix).

---

## LH-01 (High) — Range egg premium never reaches settlement

**Evidence (source-verified).** `engine/housing.ts#eggPremiumMultiplierFor:282` returns `HOUSING_GUIDE_MATRIX[kind].eggPremiumMultiplier` = 1.12 for `freerange` (`:179`) and 1 for `confinement` (`:211`). Its only source consumers are `engine/grazing.ts:100` (`RANGE_EGG_PREMIUM_PCT`) and `engine/grazing.ts:921` inside `runHousingPairFixture` (`:803`), which is referenced only by `tests/unit/engine/housing-grazing.test.ts` and `tests/unit/wire-canonical-helpers.test.ts`. The live egg sale at `tools/livestock/registry-livestock-sales.ts:745-751` uses catalog `base_price.amount_cents` (320¢/dozen) × certification × welfare × honeyGate × `productQualityMultiplier`; there is no housing/range term. The egg lot created at `registry-livestock.ts:916-965` stores no housing/grade/premium.

**Impact.** Best housing (coop + range) does not earn the advertised premium; denied range does not visibly lower egg value except through the ≤8% generic welfare multiplier. The persona's core economic comparison is broken.

**Exact fix.** In `tools/livestock/registry-livestock-sales.ts`, inside `sellLivestockProduct`, when `productId === 'eggs'`, resolve the source herd's housing from `herd.housing ?? housings.find(h => h.id === herd.housingId)?.kind` via `herdHousingSeams`/`eggPremiumMultiplierFor` (`engine/housing.ts:56-67, 282`) and multiply `baseRevenueCents` by it; persist the resulting grade/premium basis on the lot in `registry-livestock.ts#collectLivestock:916-965` (e.g. `grade: ranging ? 'free-range A' : 'A'`). Add the multiplier to the `data` block at `:999-1001`. Never read a caller `eggPremium` argument.

**Positive regression.** Seed 1, two 60-head layer flocks identical in shell quality/welfare, one `housing:'range'` with a `freerange` coop and one `confinement`; collect the same egg-unit count from each, sell with `sell_product`. Range revenue must be ~1.12× confined revenue (plus identical other multipliers).

**Negative regression.** Same range herd but no `housing='range'`/coop (or `housing:'confined'`): premium = 1.0; a caller-supplied `eggPremium: 99` or `price: 99999` is rejected by `PRODUCT_PRICE_ARGS`/ignored and cannot raise revenue.

---

## LH-02 (High) — No age clock on bought layers

**Evidence (source-verified).** `tools/livestock/registry-livestock-sales.ts#buyLivestock:1209-1219` derives `ageDays` only from a catalog `purchase_age_days` or `adult` flag; the `layer` catalog row (`catalog/data/animals/animals.json:5-21`) has neither and caller age flags are explicitly ignored (`:1199-1205`). The new herd writes `daysSinceBirth` only when `ageDays !== undefined` (`:1314`). The opening herd `H-001` has no age (`engine/scenario.ts:142-155`). `advanceHerdForTick` increments `daysSinceBirth` only if already defined (`livestock-tick.ts:661-664`). `cullClassForHerd` defaults `age = herd.daysSinceBirth ?? herd.ageDays ?? 0` (`livestock-cohorts.ts:1261`). `layerAgeFactor` returns 1 without a placement stamp (`poultry.ts:418-424`).

**Impact.** The 400-day spent-hen trigger, the 12-month late cap, and age-related lay decline cannot occur for the persona's starter flock; the second-cycle repeatability test is meaningless for age.

**Exact fix.** Add `purchase_age_days: 126` (or another documented mature pullet age) to the `layer` row of `catalog/data/animals/animals.json`; alternatively, in `buyLivestock`, initialise `daysSinceBirth` for all `layer`/`broiler` herds from a catalog-backed default. In `scenario.ts:142-155`, give `H-001` a documented `daysSinceBirth`. Ensure `cullClassForHerd` continues to read persisted truth only and never caller `ageDays`.

**Positive regression.** Buy 60 layers, then advance the fixed-seed clock past `daysSinceBirth >= 400` (via `advance_one_day`/second-year driver). `cullQuoteForHerd` must report `cullClass: 'spent_hen'` and a bounded `monthsLate`; `send_to_processing` must pay catalog 150¢/head.

**Negative regression.** Caller supplies `ageDays: 400` or `adult: true` to `buy_livestock`: both are listed in `ignoredPurchaseArgs`, the herd's age remains the catalog/state value, and no `spent_hen` class or premium appears before the real age threshold.

---

## LH-03 (High) — Species cap bypassed with a named housing

**Evidence (source-verified).** `tools/livestock/registry-livestock-sales.ts:1167-1191`: `if (housingStruct !== undefined) { checkHousingCapacity(...) } else if (currentHead + head > cap) { HOUSING_CAP_EXCEEDED }`. `HERD_CAPACITY_CAPS.layer = 1500` (`:1045`) is therefore skipped for any purchase with a valid `housingId`. `tools/registry/housing.ts#invokeCreateHousing:152-201` accepts any positive safe-integer `capacityHead` (validated only by `engine/housing.ts:302-307`). `HERD_HOUSING_CAPS` is used only as a density penalty in the tick (`livestock-tick.ts:747-750`).

**Impact.** An agent with cash can field >1,500 layers; the published cap and all dependent density/welfare constants are bypassed. This is a caller-reachable compliance/capacity hole (not a money mint — cash is debited).

**Exact fix.** In `buyLivestock`, remove the `else` so the species cap check always runs after (or before) the housing-capacity check: compute `currentHead + head > cap` unconditionally and return `HOUSING_CAP_EXCEEDED` with `{speciesId, cap, currentHead, requested}`; keep the separate `HOUSING_FULL` facility check. Add an invariant in `engine/state/invariants-livestock.ts#assertLivestock:262` that sums head per species against `HERD_CAPACITY_CAPS`.

**Positive regression.** Create a coop with `capacityHead: 20000`, then `buy_livestock species=layer head=1600 housingId=<coop>`: expect `HOUSING_CAP_EXCEEDED` (cap 1500) and no cash/ledger change.

**Negative regression.** With the same coop, buying 60 succeeds with `HOUSING_FULL` only when actual occupancy + incoming exceeds the *facility* capacity; a small coop (capacity 10) rejects 60 with `HOUSING_FULL` and no debit.

---

## LH-04 (High) — HPAI control zone / automatic response unwired

**Evidence (source-verified).** `engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE:383-397` publishes `poultryHpai: { depopulate: true, controlZoneMiles: 6.2, indemnityApplies: true }`; the only consumer of `poultryHpai` outside its definition is `tests/unit/engine/calibrated-livestock.test.ts:151`. `engine/livestock-disease.ts#HERD_PATHOGENS:13-18` = respiratory/enteric/mastitis/lameness (no HPAI). `engine/livestock-reportable.ts#REPORTABLE_PATHOGENS:17-28` includes `high_path_ai`, `orderStandstill:101` sets a quarantine, `depopulationPlan:182-231` computes `indemnity = round(valueRemoved × 0.5)` from `herd.valueCents`, and `registry-livestock-followups.ts#depopulateFollowup:453-545` posts it once and removes the herd. No control-zone geometry is stored or checked by `livestockSaleGate` (`livestock-sale-gate.ts:236-338`).

**Impact.** The defining catastrophic case is only manually reachable and incompletely modelled: no zone, no automatic depopulation on natural infection, and the published `indemnityApplies` flag is inert.

**Exact fix.** Wire `CALIBRATED_DISEASE_RESPONSE.poultryHpai` into a live path: in `engine/livestock-reportable.ts#orderStandstill`, when pathogen is `high_path_ai` and species is poultry, persist a `controlZoneMiles: 6.2` field plus an expiry on farm/herd state and add it to `livestockSaleGate` so any herd inside the zone blocks with `CONTROL_ZONE_BLOCK`; add `high_path_ai` to a poultry-only natural-disease draw in `advanceHerdDisease` gated by `depopulate`, and post the indemnity once via the existing `depopulationPlan`. Extend `assertStateInvariants` to validate zone bounds.

**Positive regression.** Report `high_path_ai` on a layer herd: after Night, herd is depopulated, a 6.2-mile zone is persisted, neighbouring poultry herds' `sell_product`/`send_to_processing` return `CONTROL_ZONE_BLOCK`, and exactly one `gov_payments` posting of 50% of removed value exists.

**Negative regression.** A caller passes `indemnityRate: 9` and `standstillDays: 1` to `depopulate`/`report_disease`: `indemnityRate` is ignored (`registry-livestock-followups.ts:539-541`); zone radius and indemnity rate come from calibrated source, not the arguments; a second `depopulate` returns `UNKNOWN_ID`/validation.

---

## LH-05 (High) — Spent-hen price differs across outlets

**Evidence (source-verified).** `engine/livestock-breeding.ts#defaultCullPriceCentsPerHead:140-158` with `DEFAULT_CULL_WEIGHT_KG.layer = 2` (`:115`) and `DEFAULT_CULL_PRICE_CENTS_PER_KG.layer = 75` (`:131`) gives 150¢ at condition 5, 120¢ at condition 3 (`cullValueCents:82-102`). `engine/livestock-ration.ts#cullPriceCurve:1094-1128` multiplies `spent_hen` by 0.25 (`:1113`), and `registry-livestock.ts#sellLivestock:1493-1501` applies it, so a spent hen earns ~30–37¢ there. `tools/registry/markets.ts#send_to_processing:1087-1089` pays catalog `spent-hens = 150¢/head` (`products/livestock.json:179-185`), and `process_livestock`→`sell_product` mints a grade-A lot at 150¢/head (`animal-care.ts:897-929`).

**Impact.** Same bird, same health, materially different revenue by outlet; the prompt's "150¢/head at the right time" is only true if the agent discovers the processor path.

**Exact fix.** Make one authoritative spent-hen price: either (a) in `registry-livestock.ts#sellLivestock`, when `cullClass === 'spent_hen'`, use `Math.max(curve.priceCentsPerHead, catalogSpentHensPrice)` sourced from `context.catalog.products` instead of the 0.25 curve, or (b) document and surface the 0.25 cull schedule in `get_cull_quote` and align `send_to_processing`/`process_livestock` to it. Prefer (a) to honour the published salvage value.

**Positive regression.** A state-derived `spent_hen` sold at condition 3 via `manage_livestock action:sell` earns the same per-head revenue (within condition multiplier) as `send_to_processing` on an identical bird in the same cash state.

**Negative regression.** A caller asserts `cullClass: 'prime'`, `priceCentsPerHead: 99999` on an old layer: `registry-livestock.ts:1476-1492` rejects the upgrade/ignores price; revenue stays at the state-derived amount.

---

## LH-06 (Medium) — `layerFeedIndex` is fixture-only

**Evidence (source-verified).** `engine/livestock-ration.ts#layerFeedIndex:882-891` (winter 1.06 / summer 0.94) is called only by `engine/grazing.ts:840` inside `runHousingPairFixture:803` and `tests/unit/engine/livestock-market-depth.test.ts`. No live input-buying, feed or settlement path applies it.

**Exact fix.** Apply `layerFeedIndex(context.completedClock.day)` when pricing/debiting `layer-ration` feed value in `registry-livestock.ts#feedLivestock:302-600` and/or `engine/livestock-tick.ts:885-891` (feedReserveValueCents), using `systemSeed`/clock day already available.

**Positive regression.** Seed 1, day 15 vs day 197: buying/feeding the same kg of layer-ration costs 1.06× vs 0.94× base; reference fixture deltas remain reproducible.

**Negative regression.** `layerFeedIndex(0)`/`layerFeedIndex(366)` throw `RangeError`; non-layer species' feed cost is unchanged.

---

## LH-07 (Medium) — Heat/ration effects gated; no herd heat-window alert

**Evidence (source-verified).** `engine/livestock-husbandry.ts#herdUnderManagement:50-72`, early return `:180`; `evaluateRation:204`, `rationSwitchPenalty:240`, `heatIntakeFactor:410-427` all live only past that gate. `engine/observe-views.ts:1610-1633` publishes current-day THI/heatDanger; `:1477-1507` publishes a field weather outlook; `engine/observe-alerts.ts#environmentalReadinessAlerts:760` has no herd heat-window alert.

**Exact fix.** In `advanceHerdForTick`, apply a baseline `heatIntakeFactor(runWx.tMaxC)` to layer `yieldMultiplier`/intake even with no management seam (keep the managed multiplier as an override, not a sum); add a `heat_window` alert in `observe-alerts.ts` derived from `forecastWeatherWithConfidence` for days with `tMaxC >= 32`, with `enablingTool: 'manage_livestock action:shelter'`.

**Positive regression.** At a seeded 36 °C day, a layer flock with no care ledger still shows reduced egg units and a forecast heat-window alert naming shelter/ventilation prep before the hot day.

**Negative regression.** Temperate days (<32 °C) leave intake/output unchanged and no heat alert; managed flocks are not double-discounted.

---

## LH-08 (Medium) — Stale-bedding health debit suppressed for fed flocks; layers excluded from winter path

**Evidence (source-verified).** `engine/care.ts:248-251` adds 0.25/day when `lastBeddingDays > 7`, but `engine/livestock-tick.ts:427-445` applies `careStatus(...).healthPenaltyPerDay` only when `!herdHasTickReserves(herd, tick)` (helper `:321-333`). `engine/livestock-husbandry.ts#winterBeddingShortfall:581-598` excludes layers via `beddingSensitiveRuminant:556-563`. `engine/livestock-welfare.ts:141-149` does penalise layer welfare.

**Exact fix.** Split the care penalty by reason: apply bedding staleness regardless of feed/water reserves (keep the feed/water gating for those reasons), or remove the reserve gate entirely; add `'layer'` to `beddingSensitiveRuminant` (rename to `beddingSensitiveSpecies`) so the cold-weather path also hits poultry.

**Positive regression.** A fed layer flock with `lastBeddingDay` 10 days old loses health/condition and lays fewer eggs than an otherwise identical flock bedded yesterday.

**Negative regression.** Fresh bedding (≤7 days) or no bedding stamp produces no penalty; welfare and sale multiplier movements remain consistent with the health change.

---

## LH-09 (Medium) — Grades not persisted/state-derived on lots; egg chore counter advisory

**Evidence (source-verified).** Egg lot creation `registry-livestock.ts:916-965` has no grade field; `registry-livestock-sales.ts:405-421` uses `gradeMultiplier` on whatever `grade`/`qualityGrade` is present (absent → 1) plus `eggShellQualityMultiplier:194-211`. `animal-care.ts#process_livestock:921-929` sets `grade: 'A'` unconditionally. `species-husbandry.ts:252` writes `eggsCollectedDozens`; only `herd-state.ts:80` and `invariants-extra.ts:441-442` reference it.

**Exact fix.** At collection, persist `grade` derived from `eggShellQualityMultiplier` and housing range status (`free-range A` vs `A` vs `B` when shell <80) on the egg lot; at `process_livestock`, derive `grade` from `herdWelfare`/condition/health instead of `'A'`. Either route `perform_species_chore collect_eggs` to `collectLivestock`'s lot-creation helper or remove the counter and have the chore call `manage_livestock action:collect`.

**Positive regression.** Two flocks with shell 96 vs 70 produce graded lots with different persisted `grade`; selling them yields different revenue without caller input; the species chore increments saleable inventory.

**Negative regression.** Caller supplies `grade: 'A+'` or `qualityGrade: 'premium'` at sale: ignored/overridden by state-derived grade; unknown grades stay neutral (1.0) per `gradeMultiplier:208-212`.

---

## LH-10 / LH-11 (Medium) — Care-task dedupe, free water credit, feed-credit precondition

**Evidence (source-verified).** `tools/registry/animal-care.ts:227-289` has no same-tick duplicate check. `engine/care.ts#creditCareReserves:379-444`: water credits `head × dailyWaterLPerHead` per call with no cap or source (`:398-405`); feed credits only when an explicit kg `inventoryLotId` lot exists (`:417-420`), contradicting the `husbandry_task` description (`:226`).

**Exact fix.** In the `husbandry_task` handler, reject a task already recorded for `(herdId, task, yearIndex, day)` with `PRECONDITION_FAILED`; in `creditCareReserves`, cap water reserve at one day's `head × waterPerHead` per tick; keep the feed lot requirement but report a clear `PREREQUISITE`/`enablingTool: buy_input` when absent, or auto-select a matching `layer-ration` lot.

**Positive regression.** Calling `husbandry_task task=water` twice in one tick: first succeeds, second returns `PRECONDITION_FAILED` with unchanged state; a single call raises water reserve by exactly one day's need.

**Negative regression.** `husbandry_task task=feed` without `inventoryLotId` on a herd with no matching lot: returns a named rejection and does not silently credit feed value; no NAV mint.

---

## LH-12 (Medium) — Caller-controlled HPAI standstill length/severity

**Evidence (source-verified).** `engine/livestock-reportable.ts#orderStandstill:114-118` uses `Math.max(1, floor(input.standstillDays ?? standstillDaysFor(pathogen)))`; `registry-livestock-followups.ts#reportDiseaseFollowup:375-379` passes caller `standstillDays`/`severity` straight through. For HPAI the published trace-back lock is not applied (only ASF uses `asfSwine.traceBackLockDays`, `:78-82`).

**Exact fix.** For `high_path_ai` (and other calibrated reportables), ignore caller `standstillDays`/`severity` and derive them from `CALIBRATED_DISEASE_RESPONSE`/`REPORTABLE_STANDSTILL_DAYS`; report ignored args in the result like other outlets.

**Positive regression.** `report_disease pathogen=high_path_ai` with no standstill args produces a 30-day quarantine (or the calibrated HPAI hold) and blocks sales for that full duration.

**Negative regression.** Caller passes `standstillDays: 1, severity: 0.1`: ignored, state shows the calibrated values, `ignoredArgs` lists both.

---

## LH-13 (Low) — Growth/lifespan constant drift and unwired helper

**Evidence (source-verified).** `engine/livestock-growth.ts:112-123` layer `marketWeightKg: 1.8` (mature 2.0) vs prompt's "birth 0.04 kg to mature 2.0 kg"; `engine/calibrated-livestock.ts:69` layer `daysToMarket: 540` vs growth curve 126; `engine/livestock.ts:4-9` re-exports `survivorsAfterDays` with no internal caller (grep: only definition/re-export/tests).

**Exact fix.** Reconcile the calibrated baseline `daysToMarket` with the growth curve (or document the 540-day productive lifespan distinctly), set `marketWeightKg: 2.0` if the published curve intends it, and either consume `survivorsAfterDays` in `settleMortality` or move it to the advisory-export list explicitly.

**Positive regression.** `weightAtAgeKg('layer', 126) === 2.0` (or documented 1.8) and calibrated 540-day survival matches the tick's implied survival within tolerance.

**Negative regression.** Non-layer species' curves and scoring hashes unchanged; no hidden growth jump at day 126.

---

## LH-14 (Low) — "60 starter" not enforced

**Evidence (source-verified).** `catalog/data/animals/animals.json:7` holds `units: "60 starter, cap 1,500"` as display text; `HERD_CAPACITY_CAPS.layer = 1500` only (`registry-livestock-sales.ts:1045`); opening starter is 60 head by scenario convention (`scenario.ts:146`).

**Exact fix.** Add `starter_head: 60` to the animal catalog schema/row and expose it via `get_herd_guide`, or record in `lat.md/livestock.md` that 60 is a scenario starter, not a gate.

**Positive regression.** `get_herd_guide` reports layer starter 60 and cap 1500; a 61-head opening scenario is visibly off-template.

**Negative regression.** No purchase is silently capped at 60; buying 61 still succeeds within the 1,500 cap.

---

## LH-15 (Low) — Observation bedding threshold mismatch

**Evidence (source-verified).** `observe-views.ts:1659-1661` sets `beddingDry = clock.day - lastBeddingDay <= 2`; `livestock-husbandry.ts#BEDDING_DRY_DAYS:520` and `livestock-welfare.ts:144` use 7 days.

**Exact fix.** Import `BEDDING_DRY_DAYS` in `observe-views.ts` and use it in `projectHerdBlocks`; add a `beddingStale` boolean when `daysSinceBedding > BEDDING_DRY_DAYS`.

**Positive regression.** On day 5 after bedding, observation shows `beddingDry: true` and no stale flag; on day 8 it shows stale, matching the health/welfare penalty.

**Negative regression.** H herds with no bedding stamp remain `undefined`, not falsely dry.

---

## LH-16 (Low) — Registering layer program lowers egg grade multiplier

**Evidence (source-verified).** `poultry.ts#registerPoultryCycle:117-135` seeds a bought layer batch with `shellQualityPct: 96`; `registry-livestock-sales.ts#eggShellQualityMultiplier:194-211` returns `96/100 = 0.96` when a laying batch exists, but returns 1 when `poultryCycle` is absent (`:203`).

**Exact fix.** Seed the bought-layer batch with `shellQualityPct: 100` (fresh starter flock) or have `eggShellQualityMultiplier` treat a missing/seed shell value as 1 until a real shell observation exists; keep the <80 alert meaningful for genuinely degraded flocks.

**Positive regression.** Registering a healthy bought flock leaves egg grade multiplier at 1.0; a molted/diseased batch with shell 70 yields 0.7.

**Negative regression.** Caller-supplied `shellQualityPct` at sale is ignored; the value comes from persisted batch state.
