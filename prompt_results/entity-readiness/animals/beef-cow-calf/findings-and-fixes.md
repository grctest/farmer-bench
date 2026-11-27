# Findings and fixes — beef cow-calf

All findings are `source-verified` from current source/catalog on 2026-11-25. No runtime probe was performed. Severity: Critical = core-loop blocker / money mint; High = advertised capability dead or economically exploitable; Medium = partial mechanic / hidden state / friction; Low localized drift.

## BC-01 — Critical: full-price calf sale bypasses weaning (money mint)

- **Where:** `src/farmbench/tools/registry/animal-care.ts#process_livestock` invoke at `:783-944`, specifically product validation `:812-828` and lot mint `:919-929`; catalog price `catalog/data/products/livestock.json:115-129`; the real gate it bypasses is `src/farmbench/engine/livestock-growth.ts#weanEligibility:240-292` exposed by `tools/livestock/registry-livestock-followups.ts#weanFollowup:1252-1301`.
- **Why:** `process_livestock` accepts `product:'beef-calf'` for any live `beef_cow_calf` head (after the 6-day arrival standstill) and mints a 150000¢/head lot with no age or weight gate. `sell_product('beef-calf')` then settles catalog price plus any `weanedHead` premium. A day-7 calf is worth a full weaned calf. The `wean` action is optional economically.
- **Fix:** In `process_livestock invoke`, when `herd.speciesId==='beef_cow_calf' && productId==='beef-calf'`, call `weanEligibility` with **herd-derived** `ageDays` (`herd.daysSinceBirth` or catalog-derived) and `weightKg` (`herd.avgWeightKg ?? weightAtAgeKg(...)`), and return `WEAN_NOT_READY` before `removeHead`/lot mint. In `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:258-1041`), require `herd.weanedHead >= quantity` for `weaned_calf`/`beef-calf` premium recognition.
- **Positive regression:** wean a ≥180 d / ≥90 kg calf, then `process_livestock` succeeds and 150000¢ + 5000¢ premium settles. **Negative regression:** a day-7 calf with `product:'beef-calf'` returns `WEAN_NOT_READY` with no inventory/head/cash change.

## BC-02 — High: caller-forged wean inputs mint premium and NAV

- **Where:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup:1258-1265` reads `daysSinceBirth`/`weightKg` from arguments; `engine/livestock-growth.ts#weanEligibility:240-292`, `#weanedHeadPremiumCents:298-305`, `engine/livestock-value.ts#weanedHerdNavCents:183-192`.
- **Why:** A caller can declare `daysSinceBirth:180, weightKg:250` on any herd and have `weanedHead` incremented, which feeds sale premium, sale-gate data and NAV. This violates "dependent reads consume persisted truth rather than caller labels".
- **Fix:** Remove the argument fallbacks; derive `daysSinceBirth` from `herd.daysSinceBirth` and `weightKg` from `herd.avgWeightKg` (or `weightAtAgeKg(species, herd.daysSinceBirth)` with no caller override). Report any supplied keys in `ignoredArgs`.
- **Positive:** a genuinely grown calf weans with the published 5000¢/head premium. **Negative:** a day-7 herd with forged `daysSinceBirth:180, weightKg:250` returns `WEAN_NOT_READY`, `weanedHead` unchanged, NAV unchanged.

## BC-03 — High: calf/cull grade is hardcoded; EPDs never reach weight or grade

- **Where:** `src/farmbench/tools/registry/animal-care.ts:927` (`grade: 'A'`); `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance:623-665` (no grade output); `src/farmbench/engine/livestock-cohorts.ts#calveAnimals:1096-1097,1145-1168` and `#advanceAnimalsGrowth:594-613`; `src/farmbench/engine/livestock-genetics.ts#selectionIndex:137`, `#inbreedingCoefficient:158`.
- **Why:** Choosing sire `beef-001` with EPDs (birth −1.5, wean 42, yearling 68, marbling 0.4) only writes `epds.birth_weight` to the genetics ledger. Newborn weight is the species constant 35 kg; growth uses a curve ceiling and feedShare; grade is always `A`. No production or price consequence.
- **Fix:** Add `epdAdjustedBirthWeightKg` in `livestock-genetics.ts` resolving catalog sire EPDs via `sireId` and apply it in `calveAnimals:1145-1156`; apply weaning/yearling EPDs as bounded multipliers in `advanceAnimalsGrowth:594-613`; add `engine/livestock-processing.ts#calfCullGrade(avgWeightKg, conditionScore, welfareScore, epds)` and call it from `process_livestock` in place of the literal `A`, feeding `gradeMultiplier` in `sellLivestockProduct`.
- **Positive:** an EPD-superior sire yields heavier calf and a higher grade/multiplier. **Negative:** a thin (BCS 2), low-welfare cull cow mints grade `C`/lower multiplier; today both cases grade `A`.

## BC-04 — High: beef cow-calf excluded from live growth curve

- **Where:** `src/farmbench/engine/livestock.ts#GROWTH_SPECIES:42` (only feedlot/swine/broiler), `#CALIBRATED_GROWTH_RATIO:52-55`; `src/farmbench/engine/livestock-tick.ts:98-106` (`CALIBRATED_SPECIES_BY_ID` includes beef but gate requires `GROWTH_RATIO[species] !== undefined`), `:984-989`, `#finalizeHerdTick:404-426`; curve at `engine/livestock-growth.ts:88-99`.
- **Why:** `growthRatio` is `undefined` for `beef_cow_calf`, so `feedGainKg=0`, `gainKg=0` and `avgWeightKg` never changes. The advertised 35→250→550→650 kg growth and FCR 6 are advisory for this entity; cull pricing falls back to `DEFAULT_CULL_WEIGHT_KG=600` (`livestock-breeding.ts:108-116`).
- **Fix:** Add `beef_cow_calf` to `GROWTH_SPECIES` (or relax the gate in `advanceHerdForTick:984-989` to use `SPECIES_LIFECYCLE_BASELINES[calibratedSpecies].feedConversionRatio` whenever `calibratedSpecies` exists), and ensure `finalizeHerdTick` writes `avgWeightKg` for the herd. Keep detail-level individual weights reconciled.
- **Positive:** after feed, `herd.avgWeightKg` increases monotonically toward 550 kg, bounded by `dailyGainCeilingKg`. **Negative:** starved herd weight does not rise; the current bug also satisfies that case, so the positive case is the discriminator.

## BC-05 — Medium: catalog ration omits mineral-mix; completeness is opt-in

- **Where:** `catalog/data/animals/animals.json:45` (`feed` lacks `mineral-mix`); `engine/livestock-ration.ts#SPECIES_RATIONS:68-72` (requires `hay`+`mineral-mix`); `engine/livestock-husbandry.ts#herdDiscipline:201-248` (only reads `herd.feedLot.components`); `tools/livestock/registry-livestock.ts#feedLivestock:365-400`.
- **Why:** The canonical catalog row for the entity does not list the required mineral, and ration completeness/switch penalties only apply once a caller sets `feedLot.components`. Winter top-up alone (`livestock-nutrition.ts#topUpWinterReserve:845-868`) never sets that seam.
- **Fix:** Add `mineral-mix` to `animals.json` beef `feed` list and emit a `rationIncomplete` notice from the winter top-up path when the herd's persisted `feedLot.components` lacks a required component.
- **Positive:** feeding `['hay','mineral-mix']` yields `complete:true`; hay-only yields the named missing-component notice. **Negative:** hay-only winter top-up with no `feedLot` today produces no completeness signal.

## BC-06 — Medium: 6-head catalog minimum not enforced

- **Where:** `catalog/data/animals/animals.json:43` (`units:'6-40'`); `tools/livestock/registry-livestock-sales.ts#buyLivestock:1137-1139` (only `head<=0` rejected), `:1156` and `:1185-1191` (max only).
- **Fix:** Add a species-aware minimum: `const min = speciesId==='beef_cow_calf' ? 6 : 1; if (head < min) return {code:'HERD_MIN_NOT_MET', data:{speciesId,min,head}}` before any ledger/mutation.
- **Positive:** 6 head succeeds. **Negative:** 5 head returns `HERD_MIN_NOT_MET` with no cash/herd change (today it succeeds).

## BC-07 — Medium: duplicate free chores in one tick

- **Where:** `tools/registry/animal-care.ts#husbandry_task invoke:247-277`; `engine/care.ts#recordCareTask:292-357` and `#creditCareReserves:379-434` (water credit has no inventory/cash debit); `tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry:1310-1377`.
- **Why:** `feed`, `water` and `inspect` cost 0 (`care.ts:49-103`), and no per-herd/per-task stamp check exists, so repeated calls in a tick add full-day water reserve and +0.5 health each time.
- **Fix:** In `recordCareTask`, reject when a `CareTaskRecord` with same `task`, `yearIndex`, `day` already exists (return `{ok:false, code:'ALREADY_DONE'}` via the handler); add the same check in `routineProcedureHusbandry` against `herd.procedures[].day`.
- **Positive:** one water task per tick credits 50 L/head and +0.5 health. **Negative:** a second water task in the same tick returns `ALREADY_DONE` with no reserve/health change.

## BC-08 — Medium: authoritative sale gate advertises deadstock code it never returns

- **Where:** `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES:40-49` and `#livestockSaleEnablingTool:66-79` vs `#livestockSaleGate:236-337` (no deadstock branch); handler-only checks at `tools/livestock/registry-livestock.ts:1546-1567`.
- **Fix:** Add a deadstock check in `livestockSaleGate` before the certificate check: if `animalIds` intersects `herd.individuals` with `status==='dead' || healthStatus==='dead'`, return `DEADSTOCK_NOT_SALEABLE` with `enablingTool` and unchanged state. Remove duplicated handler logic or delegate it to the gate.
- **Positive:** a clean sale clears as before. **Negative:** a scoped dead id sold through any gate-only outlet returns `DEADSTOCK_NOT_SALEABLE` (today it returns `OK` from the gate).

## BC-09 — Medium: parturition schedule cannot cross the year boundary and is not auto-fired

- **Where:** `tools/livestock/registry-livestock-husbandry.ts#breedLivestock:515-524` writes `dueDay: state.clock.day + gestationDays` with `dueYearIndex: state.clock.yearIndex`; `parturitionLivestock:1379-1493` is the only consumer and is a manual tool action; `observe-alerts.ts:1111` only reads it.
- **Why:** Breeding after day ~82 yields a `dueDay > 365` in the current year; no Night scheduler item fires parturition. The real calving still happens via `advanceHerdGestation`, so this is an observability/scheduling drift, not a lost birth.
- **Fix:** Normalise due date with `absoluteRunDay`/`floor((ordinal-1)/365)+1`, and add a Night pass that resolves due parturition items (or remove the scheduled item if calving is already driven by `daysBred` and label it forecast-only).
- **Positive:** breeding day 300 produces a due date in year 1, shown correctly in `get_herd_status`. **Negative:** breeding day 300 currently yields an impossible `dueYearIndex=0, dueDay=583`.

## BC-10 — Low: prompt/source symbol drift and 283-day premise

- **Where:** prompt §4 names `engine/livestock-husbandry.ts#ROUTINE_PROCEDURES` (actual `engine/routine-husbandry.ts:26`); prompt §3.1 says `createLivestockSystem` instantiates a herd (actual `src/farmbench/engine/livestock.ts:332` is a TickSystem; creation is `buyLivestock` at `registry-livestock-sales.ts:1114-1416`); prompt §3.6 states 283-day gestation "exceeds a single season" (283 < 365; `REPRODUCTION_CURVES.cow` — `livestock-growth.ts:361-366`).
- **Fix:** Documentation only: correct the prompt's symbol references and the arithmetic claim; no source change needed.
- **Positive:** docs point to live symbols. **Negative:** an agent following the current prompt looks for `ROUTINE_PROCEDURES` in the wrong file.

## BC-11 — Medium: `weaned_calf` alias advertised but not sellable

- **Where:** `tools/livestock/registry-livestock-sales.ts:103-105` (`speciesForLivestockProduct`), `:122-123` (`speciesIdsForLivestockProduct`), `:142-146` (`WEANED_LIVESTOCK_PRODUCTS`); catalog search found no `weaned_calf` product; handler `sellLivestockProduct:296-301` rejects unknown products.
- **Fix:** Either register `weaned_calf` in `catalog/data/products/livestock.json` with a catalog price (and add it to `animal.products` if needed) or remove the alias from the mapping sets and describe the premium as a `beef-calf` sale modifier only.
- **Positive:** `sell_product product:'weaned_calf'` settles at catalog price. **Negative:** today it returns `UNKNOWN_ID` regardless of `weanedHead`.

## BC-12 — Medium: caller-controlled gestation and sire birth weight

- **Where:** `tools/livestock/registry-livestock-husbandry.ts#breedLivestock:234-238` (`gestationDays`), `:344-356` (`sireBirthWeightKg`); `engine/livestock-tick.ts#herdWithDamSideWeight:515-532`; catalog EPD path unused at `engine/livestock-genetics.ts:137-158`.
- **Fix:** Remove the `gestationDays` argument (always `BREEDING_WINDOWS[species].gestationDays`) and resolve `sireBirthWeightKg` only from the genetics catalog by `sireId`; echo any caller override into `ignoredArgs`.
- **Positive:** sire `beef-001` sets a catalog-derived dystocia risk. **Negative:** caller `sireBirthWeightKg:20` currently suppresses a severe-risk dystocia roll.

## BC-13 — Low: caller-controlled commission/shrink on live-head sale

- **Where:** `tools/livestock/registry-livestock.ts#sellLivestock:1502-1523` (`commissionBps` 0..10000, `shrinkPct` 0..100) feeding `:1607-1615` net revenue.
- **Why:** Not a mint (caller can only reduce proceeds), but economics are caller-set rather than contract/state-derived, contrary to the settled-truth gate.
- **Fix:** Derive `commissionBps`/`shrinkPct` from buyer standing and transport condition in state; report caller values as `ignoredArgs`.
- **Positive:** a poor-transport sale pays the published lower multiplier. **Negative:** caller `shrinkPct:100` currently zeroes a legitimate cull sale.

## BC-14 — Verdict-level: economic viability not verifiable

- **Where:** no runtime probe authorized; `README.md:3`, `CHANGELOG.md:12` reference seed-3 profitability as a `committed-artifact`; seed 1 unprofitable. No persona-pure cow-calf margin is published.
- **Fix:** With operator authorization, run a fixed-seed (seed 3) public-dispatcher 365-day cow-calf scenario and record NAV/cash/lot/settlement deltas; do not infer from the whole-farm scripted reference.
- **Positive:** deterministic profitable cow-calf season with balanced ledger and surviving herd/genetics. **Negative:** identical seed produces a different NAV/stateHash or a negative margin hidden by BC-01.
