# Findings and fixes — broiler

Severity scale: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/doc/helper drift). All findings are **source-verified**; none rest on a runtime probe. Counts: C 0 / H 4 / M 7 / L 3.

---

## BR-01 — High — Batch-size contract not enforced; housing struct bypasses cap; incubator caps a batch at 500 eggs

**Finding.** `buyLivestock` rejects only `head <= 0` (`tools/livestock/registry-livestock-sales.ts:1137-1139`) and caps at 2,500 (`:1156`). The published 300–2,500 range (`animals.json:25`) has no minimum, so 1–299 broilers buy successfully with `OK`. Worse, when a housing struct exists, the `else if (currentHead + head > cap)` branch is skipped entirely (`:1164-1191`), so an over-capacity housing structure can place >2,500 head. The hatchery path caps a batch at `DEFAULT_INCUBATOR_CAPACITY_EGGS = 500` (`poultry.ts:30,162-168`) with 0.85 fertility, so a ≥300-chick batch needs multiple 21-day cycles.

**Fix.** In `buyLivestock` (`registry-livestock-sales.ts:1137`), add a species-aware minimum from a published `HERD_BATCH_MINIMUMS` map (broiler 300) returning `code: 'BATCH_BELOW_MINIMUM'` with `{speciesId, head, min: 300}`; always apply the species cap in addition to `checkHousingCapacity` (replace the `else if` at `:1185` with an unconditional cap check after the housing branch). In `poultry.ts`, either raise `DEFAULT_INCUBATOR_CAPACITY_EGGS` to ≥2,500/settled batch or expose an `eggs`-per-batch planning hint in `poultryAlerts` so the agent knows a 2,500-bird grow-out needs ≥6 incubator batches.

- Positive regression: buying 300 and 2,500 broilers returns `OK` with correct cash debit at 400¢/head.
- Negative regression: buying 299 returns `BATCH_BELOW_MINIMUM`; buying 2,501 (with and without a housing struct) returns `HOUSING_CAP_EXCEEDED`; `setIncubatorEggs` with 501 eggs returns `CAPACITY_EXCEEDED`.

## BR-02 — High — `placeChicks` never stamps the herd's age, disabling age-keyed broiler mechanics

**Finding.** `placeChicks` increments `herd.head` and stamps `placementYearIndex/Day` on the batch (`poultry.ts:310-319`) but does not write `herd.daysSinceBirth`. Every age-keyed broiler mechanic is therefore skipped on the primary hatchery path: the phase check requires `herd.daysSinceBirth !== undefined` (`livestock-husbandry.ts:219-231`), the brooder assessment falls back only when `brooderTempC` is set (`:286-304`), `cullClassForHerd` uses `daysSinceBirth ?? ageDays ?? 0` (`livestock-cohorts.ts:1260-1262`), and growth/readouts fall back to weight-derived age (`livestock-health.ts:252-259`). Batch `rearing → finish` at 63 d (`poultry.ts:480-494`) advances a flag only — it does not set herd age, weight or sale eligibility.

**Fix.** In `placeChicks` (`poultry.ts:310`), set `daysSinceBirth: 0` and `avgWeightKg: SPECIES_GROWTH_CURVES[broiler].birthWeightKg` (or call `weightAtAgeKg(speciesId, 0)`) on the updated herd, and derive `daysSinceBirth` each Night from `batch.placementYearIndex/Day` in `advanceLayerProgramNight` so it tracks the placed cohort. Add an invariant in `assertPoultryState` that a `rearing`/`finish` broiler batch with `birdCount > 0` has a corresponding `herd.daysSinceBirth >= 0`.

- Positive regression: after `place` at day 21 + 22 d, `herd.daysSinceBirth === 22` and `broilerPhaseForAge` returns `grower`; a `feedLot.phase='starter'` at that age draws the `HUSBANDRY_DISCIPLINE` phase-missed notice and ×0.6 gain.
- Negative regression: a hatchery-placed batch with no age stamp fails `assertStateInvariants`.

## BR-03 — High — Two grading authorities: `process_livestock` forges grade A; `sell_product` trades on that label

**Finding.** `process_livestock` inserts a meat-chicken inventory lot with `grade: 'A'` unconditionally (`tools/registry/animal-care.ts:919-929`), deriving only quantity/value from `herd.avgWeightKg` (`animal-enterprises.ts:110-145`). `sellLivestockProduct` then reads `lot.grade`/`qualityGrade` into `productQualityMultiplier` (`registry-livestock-sales.ts:407-430`) and computes `welfareHerds` from *remaining live* herds at sale time (`:442-445,610-625`) — after processing removed the herd, the welfare multiplier defaults to 1. Meanwhile `send_to_processing` grades from persisted weight and welfare through `processorDeliveryAcceptance` (`markets.ts:1070-1119`). A heat-stressed, low-condition or previously diseased-but-withdrawal-cleared batch can therefore ship as premium A through `process_livestock → sell_product`, while the same batch through `send_to_processing` is docked.

**Fix.** Replace the literal `grade: 'A'` in `animal-care.ts:927` with a state-derived grade computed from `herd.avgWeightKg`, `herd.healthPct`, `herdWelfare(state, herd).score` and any active disease (reuse `processorDeliveryAcceptance` / a shared `meatChickenGrade(herd)` helper in `livestock-processing.ts`). Have `sellLivestockProduct` prefer the state-derived grade over `lot.grade` for livestock meat products, and carry the processing-time welfare score on the lot so it cannot be lost when the herd is removed.

- Positive regression: a healthy 3.5 kg broiler graded at sale yields the same multiplier through both `send_to_processing` and `process_livestock → sell_product`.
- Negative regression: a heat-stressed / low-welfare / diseased batch yields a docked grade and reduced `revenueCents` on **both** outlets; a caller-supplied `grade:'A'` cannot upgrade it.

## BR-04 — High — `evaluateRation` requires all three phase SKUs; phase correctness trusts a caller label

**Finding.** `SPECIES_RATIONS.broiler.required` lists all three feeds (`livestock-ration.ts:63-67`) and `evaluateRation` scores completeness as the share of *all* required lines present (`:218-230`). Feeding only the phase-correct ration (e.g. starter on day 10) scores 1/3 completeness with `outputMultiplier` 0.45 (or 0.7 if a substitute is present). Separately, phase correctness is checked against the caller-set `feedLot.phase` string (`livestock-husbandry.ts:219-231`), not against the fed components — a mislabeled correct feed is penalized and a correctly labeled wrong feed passes the phase check (though completeness still docks it). The prompt's "evaluateRation scores the correct phase feed as adequate" is not the shipped behavior.

**Fix.** In `evaluateRation` (`livestock-ration.ts:179`), special-case `broiler`: derive expected phase from `broilerPhaseForAge` via a new optional `ageDays` input, treat only `broiler-<phase>` as required for that phase, and score the other two SKUs as not required (substitutes remain `cattle-grain`/`soy-meal`/`layer-ration`). In `herdDiscipline` (`livestock-husbandry.ts:203-231`), drop the `feedLot.phase !== expected` label check and infer the phase from the fed component id; keep the 7-day `rationSwitchPenalty`.

- Positive regression: day-10 broiler fed only `broiler-starter` scores `complete: true`, `outputMultiplier: 1`, no phase-missed notice, no switch penalty after day 7.
- Negative regression: day-30 broiler fed starter or finisher scores incomplete/phase-missed and gainMultiplier < 1; an abrupt switch inside 7 days adds the 0.6/day health penalty.

## BR-05 — Medium — Phase-boundary drift: engine 21/42 vs planning 0–14/14–28/28–63

**Finding.** `BROILER_PHASES` uses starter ≤21, grower ≤42, finisher thereafter (`livestock-ration.ts:105-109`), consumed by `broilerPhaseForAge` (`:112-120`). The planning document's 0–14/14–28/28–63 has no source consumer. The engine boundary is the operative one; the plan is stale.

**Fix.** Reconcile deliberately: if 21/42 is intended, update the planning document and add a source comment citing `BROILER_PHASES`; if 14/28 is the calibrated target, change `BROILER_PHASES.untilDay` to 14/28 and regenerate any golden/reference artifacts. Add a unit test pinning `broilerPhaseForAge(14)=grower` or `(21)=starter` per the chosen contract.

- Positive regression: chosen boundary holds at the boundary day and the day after.
- Negative regression: any doc/code reference to the other boundary fails a drift check.

## BR-06 — Medium — Heat intake silently skipped for unmanaged herds; no forward heat-window alert for broilers

**Finding.** `herdDiscipline` returns a `quiet` outcome before any thermal calculation when `!herdUnderManagement(herd) && !newborn && !calvedSwine` (`livestock-husbandry.ts:164-180`). A broiler bought with no care/feedLot/brooder seam and past day 7 therefore takes no `heatIntakeFactor` gain penalty (`:406-427`). Thermal health/mortality from `thermalBandsForDay` still applies via `thermalReserveForHerd` (`livestock-tick.ts:163-283`), so the two legs disagree. `buildObservation` exposes only `weather.heatDome` armed/streak (`observe.ts:1415-1420`); no livestock-facing approaching-heat-window alert exists (`observe-alerts.ts:887` is crop flowering heat only).

**Fix.** Move the heat-intake block (`livestock-husbandry.ts:406-427`) above the `herdUnderManagement` early return, or add `thermal` to the always-on newborn/conditions branch; add a `broiler:heat_window` alert in `observe-alerts.ts` when a forecast ≥32 °C day falls within the next 3 days, naming `manage_livestock action:microclimate` and `manage_water_ops` as enabling tools.

- Positive regression: a 36 °C day cuts `gainMultiplier` to ~0.8 for both managed and unmanaged broiler herds; an approaching heat window appears in `buildObservation().alerts` 3 days ahead with an enabling tool.
- Negative regression: a cool day produces no heat alert and no intake penalty.

## BR-07 — Medium — Brooder/litter chores write fields the tick never reads

**Finding.** `performSpeciesChore('check_brooder')` writes `speciesDetail.brooderTempC` and `manage_litter` writes `speciesDetail.litterConditionPct` (`species-husbandry.ts:195-208,300-311`), but `herdDiscipline` reads top-level `herd.brooderTempC` (`livestock-husbandry.ts:287-304`) and `herd.care.lastBeddingDay` (`:357-371`). Only `manage_livestock action:microclimate` writes the field the tick consumes (`registry-livestock-husbandry.ts:1181`), and only `husbandry_task bedding` writes the care bedding stamp (`care.ts:327-329`). The "brooder check" and "litter management" chores therefore do not relieve the penalties they advertise; they only add `healthDelta` and a ledger cost.

**Fix.** In `performSpeciesChore` (`species-husbandry.ts:195-208`), also write `herd.brooderTempC` for `check_brooder` and call `recordCareTask(state, herdId, 'bedding', clock)` for `manage_litter`, so both seams feed the live penalty logic; or make `herdDiscipline` read `herd.speciesDetail.brooderTempC ?? herd.brooderTempC` and `speciesDetail.lastLitterDay` as a bedding-freshness fallback.

- Positive regression: after `check_brooder` at day 3, an `assessBrooder` call on the resulting herd returns `BROODER_OK`; after `manage_litter`, cold-wet/bedding penalty no longer fires within 7 days.
- Negative regression: skipping both chores leaves the cold/stale-bed health and mortality penalty intact.

## BR-08 — Medium — Care tasks can be claimed repeatedly within one tick

**Finding.** `recordCareTask` (`care.ts:292-357`) appends a record on every call with no same-day dedup; `husbandry_task` (animal-care.ts:227-304) and `performSpeciesChore` (`species-husbandry.ts:169-342`, except `collect_eggs`) do not check for an existing stamp in the current tick. A caller can claim `bedding`/`feed`/`vet` multiple times per tick, each applying `healthDelta` and paying cost; `water` credits `waterReserveL` for free (`care.ts:398-405`).

**Fix.** Add a per-tick guard in `recordCareTask` and `performSpeciesChore`: if a record/chore with the same `task`/`choreId` exists with `yearIndex === clock.yearIndex && day === clock.day && phase === clock.phase`, return the unchanged state (or a `PRECONDITION_FAILED` result) before posting cost or applying `healthDelta`. Keep the existing `collect_eggs` guard as the pattern.

- Positive regression: a given task claimed twice in the same tick mutates state only once and posts one ledger row.
- Negative regression: the same task claimed in the next phase tick succeeds normally.

## BR-09 — Medium — HPAI control zone unwired; HPAI cannot arise naturally; caller can declare it

**Finding.** `CALIBRATED_DISEASE_RESPONSE.poultryHpai.controlZoneMiles = 6.2` (`calibrated-livestock.ts:392-396`) has no consumer (grep shows only `asfSwine.traceBackLockDays` used at `livestock-reportable.ts:80`). `HERD_PATHOGENS` is `respiratory|enteric|mastitis|lameness` (`livestock-disease.ts:13-18`), so `advanceHerdDisease` never rolls HPAI. `reportDiseaseFollowup` (`followups.ts:366-434`) accepts any reportable pathogen from the caller; `fromLiveOutbreak` only labels the response. A caller can declare HPAI on a healthy herd and then `depopulate` for a 50% indemnity, converting herd book value to cash without an outbreak.

**Fix.** Wire the control zone: in `orderStandstill` (`livestock-reportable.ts:101`), when pathogen is `high_path_ai` and the herd is poultry, set `controlZoneMiles = CALIBRATED_DISEASE_RESPONSE.poultryHpai.controlZoneMiles` and have `standstillStatus`/`get_herd_status` publish it and block movements within that radius. Gate `reportDiseaseFollowup` on a seeded outbreak (`herd.disease` present with that pathogen) unless the caller supplies an approved evidence artifact; make `depopulationPlan` require `poultryHpai.depopulate` and mark indemnity once per `movementId`/herd as `depopulationPlan` already caps value removed.

- Positive regression: a natural/seeded HPAI outbreak sets a 6.2-mile zone and permits one indemnity posting per depopulated head value.
- Negative regression: `report_disease high_path_ai` on a healthy herd returns `PRECONDITION_FAILED`; no control-zone field appears for a non-HPAI standstill.

## BR-10 — Medium — No maturity gate on broiler sale; cull age threshold unreachable within a grow-out

**Finding.** `livestockSaleGate` (`livestock-sale-gate.ts:236-337`) checks standstill, quarantine, withdrawal and certificate but never `avgWeightKg` or age. `cullClassForHerd` treats broilers as layers and only calls them `spent_hen` at age ≥400 days or condition ≤2 or health <70 (`livestock-cohorts.ts:1256-1272`) — a 63-day grow-out never reaches the age threshold. An agent can sell a day-5 chick batch (tiny lb yield) or a day-200 batch (feed burned) with `OK`; only economics, not gates, differentiate.

**Fix.** Add a broiler-specific gate in `livestockSaleGate` (or a `growthSaleGate` helper called by all outlets): require `herd.daysSinceBirth >= BROILER_MIN_MARKET_DAYS` (~49) and `avgWeightKg >= COHORT_MARKET_WEIGHT_KG.broiler * 0.9` before `OK`, returning `IMMATURE_BATCH` with `enablingTool: 'manage_livestock action:feed'` and the days/weight remaining; apply a `lateSaleFeedWaste` notice beyond `daysToMarket + 14`. Keep the health/withdrawal gates authoritative.

- Positive regression: a 3.3 kg / ~60 d broiler batch clears the gate; a 1 kg / day-20 batch returns `IMMATURE_BATCH` with specific prerequisites.
- Negative regression: a quarantined or withdrawal-active batch is still blocked regardless of weight (no bypass).

## BR-11 — Medium — Two independent manure accumulations can diverge

**Finding.** The tick accrues `herd.manureKg` from the catalog 0.03 kg/head/day (`livestock-tick.ts:1087`, `animals.json:33`), consumed by `apply_manure` (`tools/registry/manure.ts:215,604`). Independently, `advanceManureStorageNight` fills facility `levelKg` from `dailyManureKg` computed via `manureForDays(calibratedSpecies, head, 1)` (`manure-storage.ts:266-305`), and `manage_manure action:sell` sells from that facility. Both are head-derived 0.03 kg/day but neither reads the other; applications draw down storage via `appliedTodayKg`, not by transferring herd manure into it. The two stores can drift in multi-herd or capacity-overflow runs, and `apply_manure` never credits storage.

**Fix.** Make one authority: have `apply_manure` move `herd.manureKg` into the storage facility (or into inventory) before field application, and have `advanceManureStorageNight` fill from the sum of `herd.manureKg` deltas rather than a fresh `dailyManureKg` estimate; add an invariant that `herd.manureKg` and storage level satisfy the documented reconciliation within a tick.

- Positive regression: after a day with one 1,000-head broiler herd, the sum of `herd.manureKg` deltas equals the storage fill; applying 30 kg reduces the same pool used by `sell`.
- Negative regression: a stale or negative manure store fails `assertStateInvariants`.

## BR-12 — Low — `ROUTINE_PROCEDURES` has no broiler-specific procedure

**Finding.** `ROUTINE_PROCEDURES` (`routine-husbandry.ts:26-80`) contains dehorn/castrate/tag_id/hoof_trim/dental; only `tag_id` allows broiler. Broiler chores live in a different table (`SPECIES_CHORES.check_brooder/manage_litter`, `species-husbandry.ts:92-135`). The prompt explicitly checks `ROUTINE_PROCEDURES`; as written, the advertised table does not describe broiler husbandry.

**Fix.** Either add `broiler_band`/`vent_check` entries with `allowedSpecies: ['broiler']` to `ROUTINE_PROCEDURES` and wire them through `manageLivestock`, or document in `lat.md/livestock-systems.md` that broiler routine work is owned by `SPECIES_CHORES`/`perform_species_chore` and add a cross-reference comment in `routine-husbandry.ts`.

- Positive regression: a broiler herd can perform every documented routine procedure applicable to poultry without a `WRONG_SPECIES` code.
- Negative regression: a cattle-only procedure still rejects a broiler herd.

## BR-13 — Low — Duplicated capacity constants invite drift

**Finding.** `HERD_CAPACITY_CAPS` (`registry-livestock-sales.ts:1044-1052`) and `HERD_HOUSING_CAPS` (`livestock-constants.ts:7-15`) repeat the same per-species values with a comment saying they are deliberately duplicated to respect the engine/tools boundary. Both currently say broiler 2,500, so no present defect; future edits can desynchronize buy-side and tick-side caps.

**Fix.** Keep the boundary but add a build-time/test assertion that the two maps agree for every species (a small function in `livestock-constants.ts` imported by a test, not by the tool layer), or source both from one catalog field.

- Positive regression: the equality assertion passes for all species including broiler.
- Negative regression: changing one map without the other fails the check.

## BR-14 — Low — `live_sale_only` helper has no live caller

**Finding.** `enterpriseDailyOutput` (`livestock-depth.ts:428-464`) publishes `unit: 'live_sale_only', unitsPerDay: 0` for broiler, but grep finds no callers. The intended behavior (no daily accrual) is actually enforced by the catalog's `daily_product_units_per_head = 0` (`animals.json:32`) and by NAV holding book value (`scoring.ts:387-395`), so this is an advisory-only published helper, not a functional gap.

**Fix.** Either call `enterpriseDailyOutput` in `buildObservation`/`herdDecisionProjection` to publish the "realised at sale" note to the agent, or mark it explicitly as a documented reference helper and add a test asserting the catalog zero-units invariant that makes it redundant.

- Positive regression: observation for a broiler herd states that value is realized only at sale, sourced from `enterpriseDailyOutput`.
- Negative regression: a layer herd still shows daily egg units, a broiler herd shows none.
