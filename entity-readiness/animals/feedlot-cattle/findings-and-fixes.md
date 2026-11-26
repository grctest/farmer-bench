# Findings and fixes — feedlot cattle

Ranked by severity. Every finding states the current source truth, an exact fix site/symbol, and one positive plus one negative regression scenario. All evidence is `source-verified` unless noted; no runtime probe was executed.

## Critical

### FL-02 — Carcass grade is hard-coded `'A'`; no grade-based price exists

**Why Critical:** The advertised product is a *graded* carcass at 210¢/lb with heavier/better-grading cattle earning more. The shipped code never assigns a beef grade, so the entire quality-to-price stage is dead and a grass-only finish cannot be penalized at sale.

**Evidence:** `src/farmbench/tools/registry/animal-care.ts:927` mints `grade: 'A'` unconditionally; `src/farmbench/engine/livestock-processing.ts:623-665` (`processorDeliveryAcceptance`) returns only `{accepted, priceMultiplier, reasons, nextSlotDay}` — no grade; `src/farmbench/engine/market-sale-paths.ts:22-37` (`GRADE_DISCOUNTS`) has no beef ladder and `A: 0` ⇒ `GRADE_MULTIPLIERS['A'] = 1`; `sellLivestockProduct` `src/farmbench/tools/livestock/registry-livestock-sales.ts:407-430` reads `lot.grade`; `send_to_processing` `src/farmbench/tools/registry/markets.ts:1075-1079` prices `weightLb × 0.62 × 210` with no grade term.

**Fix:** Add a catalog-backed beef grade ladder (e.g. `prime/choice/select/standard`) in `src/farmbench/catalog/data/products/` + `GRADE_DISCOUNTS` (`engine/market-sale-paths.ts:22`); implement `beefCarcassGrade(input:{avgWeightKg, feedLotComponents, healthPct, disease})` in `engine/livestock-processing.ts` and call it from `process_livestock` (`tools/registry/animal-care.ts:897-929`) to persist a derived grade instead of `'A'`; apply the same grade multiplier in `send_to_processing` (`tools/registry/markets.ts:1057-1079`) via `processorDeliveryAcceptance`; ignore caller `grade` arguments.

- **Positive regression:** Feed a 60-head pen grain+hay to 650 kg with high health → minted lot grade `prime` and cash per lb > a `select` lot at the same weight.
- **Negative regression:** Grass-only (`hay` only) or diseased/low-health pen → grade `standard`, price per lb materially lower; caller-supplied `grade:'prime'` is ignored.

### FL-03 — Live tick starts feedlot at 250 kg, not 380 kg; 180-day finish impossible

**Why Critical:** The persona's central promise (380→650 kg in 180 days at 1.5 kg/day) is arithmetically unreachable in the live tick, and two authoritative constants disagree.

**Evidence:** `buyLivestock` `src/farmbench/tools/livestock/registry-livestock-sales.ts:1299-1328` never sets `avgWeightKg`; `finalizeHerdTick` `src/farmbench/engine/livestock-tick.ts:410-411` falls back to `CALIBRATED_START_WEIGHT_KG[feedlot]`; `src/farmbench/engine/livestock.ts:57-60` sets that from `SPECIES_GROWTH_CURVES.feedlot.weanWeightKg = 250` (`livestock-growth.ts:54-59`). Meanwhile `COHORT_START_WEIGHT_KG.feedlot = 380` (`engine/livestock-health.ts:178-182`) is used only by `cohortStatus` `:250-251`. At the 1.5 kg/day ceiling (`dailyGainCeilingKg`, `livestock-growth.ts:169-180`), 250→650 needs ≈267 days.

**Fix:** Persist `avgWeightKg` at purchase from a catalog field (`purchase_weight_kg`) or a single shared `FEEDLOT_PURCHASE_WEIGHT_KG = 380` exported from `engine/livestock-growth.ts`; make `CALIBRATED_START_WEIGHT_KG` and `COHORT_START_WEIGHT_KG` reference that one constant; set `daysSinceBirth` from the same purchase contract.

- **Positive regression:** Buy 60 head at 380 kg, feed grain+hay 180 days → `avgWeightKg ≈ 650` and sale grade/weight reflect a finished carcass.
- **Negative regression:** Skip feed or feed grass-only for 180 days → `avgWeightKg` well below 650 (gain capped and ration multiplier applied), sale value lower.

## High

### FL-01 — `beef_feedlot` alias not resolvable at buy time

**Evidence:** `canonicalSpeciesId` `src/farmbench/tools/livestock/registry-livestock-sales.ts:1075-1111` has no `beef_feedlot` case; the alias exists only in `SPECIES_LIFECYCLE_BASELINES` (`engine/calibrated-livestock.ts:25-50`) and the internal tick map (`engine/livestock-tick.ts:98-106`). A `buy_livestock species=beef_feedlot` call returns `UNKNOWN_SPECIES` at `:1127-1129`.

**Fix:** Add `case 'beef_feedlot': return 'feedlot';` to `canonicalSpeciesId` (`registry-livestock-sales.ts:1075`) and add the alias to the provider-facing schema description (`tools/livestock/livestock.ts:31`).

- **Positive regression:** `buy_livestock species=beef_feedlot head=60` creates one `feedlot` herd at 120000¢/head with no distinct species minted.
- **Negative regression:** An unrelated alias (`beef_dairy`) still returns `UNKNOWN_SPECIES` and no ledger entry.

### FL-04 — Phase gain penalty is caller-controlled and not consumed by the nightly cattle discipline

**Evidence:** `cattlePhaseGainFactor` (`engine/livestock-ration.ts:131-139`) is imported only by `registry-livestock.ts:29-30`; applied at `:467-473` only when the caller supplies `phase`. `herdDiscipline` applies a phase mismatch penalty only for `broiler` (`engine/livestock-husbandry.ts:219-231`); the engine has no cattle-phase import. `buyLivestock` sets `daysSinceBirth` only from catalog `purchase_age_days` (absent for feedlot, `animals.json`), so `cattlePhaseForAgeDays(herd.daysSinceBirth ?? 0)` is permanently `starter` and `finisher` (>365 d) is unreachable in a 365-day run.

**Fix:** Persist a purchase `daysSinceBirth`/`ageDays` for feedlot (see FL-03); call `cattlePhaseForAgeDays` and `cattlePhaseGainFactor` inside `herdDiscipline` (`engine/livestock-husbandry.ts:201-248`) for `isCattle` species, multiplying `gainMultiplier` from the persisted feed phase; stop deriving credited gain from the caller's `phase` in `registry-livestock.ts:470-473` (keep it as a declared label only).

- **Positive regression:** A 200-day-old feedlot herd fed with `phase:'starter'` loses gain at night versus one fed `phase:'grower'`.
- **Negative regression:** Correctly phased pen keeps full gain; omitting `phase` cannot be used to bypass the penalty.

### FL-05 — Humidity/THI does not reach the production heat path

**Evidence:** `heatIntakeFactor(tMaxC: number)` (`engine/livestock-ration.ts:727-731`) and `thermalBandsForDay` (`:791-817`) take dry-bulb temperature only; `herdDiscipline` passes `weather.tMaxC` (`livestock-husbandry.ts:410-421`). `heatStressIndex`/`heatStressDanger` (`livestock-depth.ts:267-282`) are used only in observation (`observe-views.ts:1606-1624`).

**Fix:** Extend `heatIntakeFactor`/`thermalBandsForDay` to accept `relativeHumidityPct` (or THI), compute `heatStressIndex(tMaxC, rh)` in `herdDiscipline` using the same `weatherForRunDay` result, and pass humidity from `createLivestockSystem.run` (`engine/livestock.ts:368-373`). Keep a bounded band so current dry-bulb-only behavior is the zero-humidity reference.

- **Positive regression:** Same 34 °C day at 80% RH cuts gain/health more than at 30% RH.
- **Negative regression:** Moderate 24 °C day with any humidity leaves gain unchanged.

### FL-06 — Feedlot facility capacities (600 CFO / 1000 open lot) have no agent-writable seam

**Evidence:** Catalog rows `facility_beef_confinement_barn` (600, CFO) and `facility_beef_open_lot` (1000, non-CFO) in `animals.json#manure_facilities`; read by `manureManagementStatus` (`engine/manure-management.ts:69-92`). `STARTING_FACILITIES_BY_CONFIG.standard` (`:56-66`) contains only swine/apiary instances. `buyLivestock` reads `housingId` (`registry-livestock-sales.ts:1160`) but the generated schema omits `housingId` (`input-schema-fallbacks.ts:422-571`); `create_housing` (`tools/registry/housing.ts:688`) takes an arbitrary `capacityHead` with no facility catalog link.

**Fix:** Add `facilityId`/`housingId` to the fallback schema for `buy_livestock` and `create_housing`; validate against `catalog.animals.manure_facilities` and store on `state.housings`/`herd`; feed `is_cfo`/`design_head_capacity`/`au_factor` into `checkHousingCapacity` (`engine/housing.ts`) and `manureManagementStatus` (`engine/manure-management.ts:80-105`).

- **Positive regression:** Creating a 600-head CFO pen and stocking 60 head yields CFO AU capacity and an MMP-relevant classification; open lot yields different AU/fee.
- **Negative regression:** Requesting 700 head into the 600-head CFO facility is rejected before any ledger posting.

## Medium

### FL-07 — `cullClassForHerd` advisory-only; processor weight gate is a no-op for feedlot

**Evidence:** `cullClassForHerd` (`engine/livestock-cohorts.ts:1256-1296`) falls through to the generic open-cow/prime branch for `feedlot` (based on `daysOpen`/`conditionScore`), is consumed only as an observation slice (`observe-views.ts:576-590`) and `manage_livestock` readout (`registry-livestock.ts:1337`), not by any sale gate. `processorWeightBounds` (`livestock-processing.ts:158-182`) falls back to `herd.avgWeightKg` because the feedlot catalog row has no `weight_kg`, so min=max=current weight and under/overweight never reject.

**Fix:** Add a feedlot branch in `cullClassForHerd` deriving readiness from `avgWeightKg / marketWeightKg`, `daysOnFeed` and health; wire the assessment into `send_to_processing` (`markets.ts:991-1120`) and `process_livestock` (`animal-care.ts:840`) as a declared readiness gate; add `min_weight_kg`/`max_weight_kg` to the feedlot catalog row so `processorWeightBounds` can reject early/late loads.

- **Positive regression:** 650 kg healthy pen → `ready` class and `processorDeliveryAcceptance` passes; 300 kg pen → `not_ready` rejection code.
- **Negative regression:** Caller-supplied `cullClass`/`minWeightKg` cannot upgrade readiness.

### FL-08 — Daily chores can be claimed twice in one tick; water reserve is free to refill

**Evidence:** `recordCareTask` appends a record unconditionally (`engine/care.ts:292-345`); `creditCareReserves` water branch adds `head × dailyWaterLPerHead` with no inventory backing (`care.ts:398-405`); no same-tick guard in `husbandry_task` (`tools/registry/animal-care.ts:227-289`). Scheduler bypass is documented (`lat.md/scheduler.md:3,11`).

**Fix:** In `recordCareTask` (`care.ts:292`) reject/return unchanged when `herd.care.recentTasks` already contains the same `(task, yearIndex, day, phase)`; route water credit through a metered source or cap at one day's need per tick.

- **Positive regression:** Two `husbandry_task task=water` calls in the same day credit 40 L/head once and the second returns a specific `ALREADY_DONE` code.
- **Negative regression:** The same task on the next day succeeds; a failed/unfunded first call leaves the task claimable.

### FL-09 — No forward heat-window alert for the pen

**Evidence:** `buildObservation` publishes same-day `thi`/`heatDanger`/`thermalThreshold` (`observe-views.ts:1603-1626`); `observe-alerts.ts` has no herd heat-window alert (crop flowering heat at `:884` only). `get_weather_forecast` exists as a separate read.

**Fix:** In `observe-alerts.ts`, project `forecastWeather`/`forecastWeatherWithConfidence` (`engine/weather.ts`) for the next 3–5 days into a herd-level alert with `enablingTool: 'manage_livestock action:shelter'`; include in `buildObservation` notice slice.

- **Positive regression:** A forecast ≥35 °C day within 5 days raises a named heat-window alert before the hot tick.
- **Negative regression:** Moderate forecast produces no alert.

### FL-10 — Manure generation/application labour and facility handling not priced

**Evidence:** `livestock-tick.ts:1088-1089` comments `manure handling labor cost is explicitly not_modeled`; `apply_manure` description `tools/registry/manure.ts:652` says application labour/machinery/cost not modeled; facility change has no handling effect (FL-06).

**Fix:** Add a per-tick manure-handling cost handle (facility-dependent) in `finalizeHerdTick` (`engine/livestock-tick.ts:353-513`) and an application labour charge in `applyManure` (`tools/registry/manure.ts:176-668`) posted through `postLedgerEntry`, gated on facility from `manure_facilities`.

- **Positive regression:** Buying a handling facility reduces per-head manure cost and NAV reflects the difference.
- **Negative regression:** No facility → full manual rate charged; caller cannot omit the fee by suppressing arguments.

### FL-11 — `advanceHerdDetail` unreachable under `standard` ruleset

**Evidence:** `resolveLivestockDetail` rejects non-herd detail under `standard` (`engine/run-config.ts:165-177`); `advanceHerdForTick` applies detail only when `livestockDetail !== 'herd'` (`livestock-tick.ts:1226-1258`). Thus `weightAtAgeKg`-based per-head detail is not part of the default persona path.

**Fix:** If detail-level growth is intended to be in scope, either expose a state-derived detail mode for feedlot pens under `standard` (with hash-comparability carve-out) or document that stage-6/7 detail mechanics are `realism_v1`-only and exclude them from persona claims.

- **Positive regression:** Under `realism_v1` with `livestock-detail cohort`, individual weights advance and appear in `get_herd_status detail=cohort`.
- **Negative regression:** Under `standard`, passing `detail:'individual'` is rejected and hashes stay bit-identical.

## Low

### FL-12 — `createLivestockSystem` named as herd instantiator in docs but is a tick system

**Evidence:** `lat.md/livestock.md:11` and the prompt §4 point at `createLivestockSystem` for "instantiates a real herd"; actual instantiation is `createId('herd', …)` in `buyLivestock` (`registry-livestock-sales.ts:1284`). `createLivestockSystem` is a `TickSystem` (`engine/livestock.ts:332-682`).

**Fix:** Update `lat.md/livestock.md:11` / code `@lat` anchors to link `buyLivestock` for instantiation and `createLivestockSystem` for tick advancement. (Audit must not edit `lat.md`; this is a follow-up task for the owning team.)

- **Positive regression:** A doc-reader following the link lands on the herd-creation symbol.
- **Negative regression:** No code behavior change; golden hashes unchanged.

### FL-13 — Dead livestock helpers re-exported and kept intentionally

**Evidence:** Header note `engine/livestock-tick.ts:2-5` says `updateLivestockExtended`/`mortalityCheck` are superseded stubs and `milkPriceCents`, `auctionPriceCents`, `contractQualityGrade`, `processorDeliveryAccepted` have no callers; `engine/livestock.ts:112-167` defines the stubs and `:684-700` re-exports the dead helpers.

**Fix:** Remove the dead exports from `engine/livestock.ts:684-700` and the stub bodies `:112-167`, or mark `@deprecated` and exclude from the API manifest if compatibility is required.

- **Positive regression:** API barrel manifest shrinks by the dead symbols; no live caller breaks.
- **Negative regression:** A search for callers of `processorDeliveryAccepted` returns none before and after removal.

### FL-14 — Catalog feed list disagrees with `SPECIES_RATIONS` for feedlot

**Evidence:** `animals.json` feedlot `feed: ['layer-ration','hay','silage']` vs `engine/livestock-ration.ts:73-77` `required: ['cattle-grain','hay']`, `substitutes:['silage']`. The catalog list is not consumed by the ration evaluator, so an agent reading `get_animal_catalog` may feed `layer-ration` and get a 0.45 completeness multiplier.

**Fix:** Align `animals.json` feedlot `feed` to `['cattle-grain','hay','silage']` with a documented `required`/`substitutes` split, and have `SPECIES_RATIONS` read from the catalog where practical.

- **Positive regression:** Catalog readout and `evaluateRation` agree that grain+hay is complete.
- **Negative regression:** `layer-ration` alone still reports incomplete for feedlot.
