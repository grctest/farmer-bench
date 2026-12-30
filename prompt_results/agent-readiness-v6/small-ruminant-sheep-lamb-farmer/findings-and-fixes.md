# Findings and fixes

Derived from current source on 2026-12-28 for `prompts/scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md`. All evidence is `source-verified`; no runtime probe was executed.

No Critical findings (no core-loop blocker, state corruption, harness crash or money mint) were reproduced. No prior finding is carried forward without re-derivation; F12-01 and F12-02 (listed resolved) were re-confirmed fixed in current source.

---

## F12-03 — High — direct `manage_livestock action=drench` bypasses treatment precision, product rules, real withdrawal and the resistance accumulator

**Evidence class:** source-verified.

**Where:**
- `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions` (`if (action === 'drench')` branch)
- contrasted with `src/farmbench/engine/herd-work.ts#runDrenchDecision` and `src/farmbench/tools/livestock/registry-livestock-parasites.ts` imports (no `assessTreatmentPrecision`, no `TREATMENT_PRODUCT_RULES`, no `herdWork.drenchResistance`).

**What is wrong (current source):**
1. `drench` accepts any free-text `product` (defaults to `'wormer'`) and never calls `assessTreatmentPrecision` or matches `TREATMENT_PRODUCT_RULES` for species/withdrawal/vet-script, unlike `runDrenchDecision` which does both.
2. It hardcodes `recordTreatment(herd.id, product, state.clock.ticks, 48)`, ignoring the product's published `defaultWithdrawalTicks`; the return reports `withdrawalTicks: 48` regardless of product.
3. It does not update the per-herd resistance accumulator (`extendedSystems.herdWork.drenchResistance`) and does not clear `parasiteProgramme.fecEpg` on a ≥0.9 clean-out, so the mustered `drench` and direct `drench` settle different biology and different compliance exposure for the same farm state.
4. Economic exploit: an agent can use the direct path to avoid resistance build-up, avoid `VET_SCRIPT_REQUIRED`/species-product refusal, and shorten withholding to 48 ticks, while `manage_herd_work status` continues to report zero resistance.

**Fix (exact symbols):**
- In `handleParasiteActions` `drench` branch, mirror `runDrenchDecision`: resolve the product via `TREATMENT_PRODUCT_RULES.find(r => r.productId === product)`; reject unknown with `VALIDATION_ERROR`; reject species mismatch with `PRODUCT_SPECIES_MISMATCH`; call `assessTreatmentPrecision({ speciesId: herd.speciesId, product, state, herdId })` and return its code; use `rule.defaultWithdrawalTicks`; on `drenchEfficacy(...).efficacy >= 0.9` clear `parasiteProgramme.fecEpg` and lift health via the shared formula; add the same resistance accumulator update as `runDrenchDecision` (preferably extract a single shared `applyDrench` helper in `src/farmbench/engine/livestock-husbandry.ts` and call it from both paths).
- Remove the hardcoded `48` and return the rule's withdrawal.

**Regression scenarios:**
- *Positive:* sheep herd, `manage_livestock action=drench product=<restricted wormer>` with no vet script → `VET_SCRIPT_REQUIRED`; with an allowed, species-matched product → OK, `withdrawalTicks === rule.defaultWithdrawalTicks`, `drenchResistance` and `herdWork.lastDrenchProduct` update, and a ≥0.9 FEC-driven clean-out clears `parasiteProgramme.fecEpg`.
- *Negative:* `manage_livestock action=drench product=cattle-only-product` on sheep → `PRODUCT_SPECIES_MISMATCH`; retry with the same product immediately → no double resistance/mutation; unknown product → `VALIDATION_ERROR`, no cash posted.

---

## F12-04 — Medium — `husbandry_task task=shear` returns `OK`, charges cost and stamps care on an already-shorn flock

**Evidence class:** source-verified.

**Where:** `src/farmbench/tools/registry/animal-care.ts` (the `rawTask === 'shear' && herd.speciesId === 'sheep'` block) calling `applyWoolClip` without checking `clip.code`.

**What is wrong:**
- `applyWoolClip` returns `{ code: 'ALREADY_SHEARED', woolLb: 0 }` when `woolLastShearYearIndex === clock.yearIndex` (or the `WOOL-<year>-<herd>` lot already exists).
- `husbandry_task` ignores that code, pays the 2000c care cost, records the care task and returns `code: 'OK'`. Compare `shear_wool`, which returns `ALREADY_SHEARED`. No double wool is minted, but the agent is charged twice and told the shear succeeded.

**Fix:** in `animal-care.ts`, capture the `applyWoolClip` result and, when `clip.code !== 'OK'`, return `{ state: before-paid-state, code: clip.code }` (or at minimum return the clip code and skip the care cost). Also avoid pre-charging the shear when the annual gate is already closed. Prefer extracting the guard to `shearEligible(herd, clock)` in `livestock-husbandry.ts` and checking it before `payCost`.

**Regression scenarios:**
- *Positive:* sheep flock shorn this year, `husbandry_task task=shear` again → `ALREADY_SHEARED`, no cash debit, no duplicate inventory lot, one `shear` care record for the year.
- *Negative:* first shear this year → OK, one `WOOL-<year>-<herd>` lot, `care.lastShearYearIndex` set, cost posted once.

---

## F12-05 — Medium — overlapping hoof procedures with no cross-path guard

**Evidence class:** source-verified.

**Where:**
- `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` (`hoof_trim` 1400c × head, care `foot_trim`)
- `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`hoof_check` 1600c, care `foot_trim`)
- `src/farmbench/engine/herd-work.ts#runHoofTrimSession` (3000c, care `foot_trim`)
- `src/farmbench/tools/registry/animal-care.ts` `husbandry_task foot_trim` (3000c, care `foot_trim`)

**What is wrong:** four agent-facing paths record the same `foot_trim` care duty with different costs and different guards. The direct routine procedure and the mustered session can both fire on the same day; none share a "hoof already handled today" gate, so an agent can pay repeatedly or double-stamp care without a clear rule.

**Fix:** add one shared once-per-day/per-interval guard for the `foot_trim` duty in `src/farmbench/engine/care.ts` (e.g. `footTrimDue(herd, clock)`) and require all four callers to consult it; or route `manage_livestock hoof_trim` and `perform_species_chore hoof_check` through the same `recordCareTask` claim (`careTaskClaimedThisTick` already exists) and return `PRECONDITION_FAILED` with an enabling tool when already done this tick.

**Regression scenarios:**
- *Positive:* after `perform_species_chore hoof_check`, a same-day `manage_livestock action=hoof_trim` → `PRECONDITION_FAILED`, no charge, no second care row.
- *Negative:* next day a different path succeeds; `get_species_status` still reports the 60-day interval.

---

## F12-06 — Low — `manage_livestock` schema rejects `skill` although the handler echoes it as ignored

**Evidence class:** source-verified.

**Where:** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` filters `!(isLivestock && key === 'skill')`, while `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` builds `ignoredArgs` from `input['skill']`.

**What is wrong:** a caller who includes `skill` gets a closed-schema `VALIDATION_ERROR` (unknown property) instead of the documented ignored-arg echo. The audience prompt says caller `skill` is ignored where required; the boundary rejects it instead.

**Fix:** either remove `'skill'` from `routineProcedureHusbandry`'s ignored-echo list and document it as rejected, or stop excluding `skill` in `fallbackArgKeysFor` and rely on the existing ignored-arg policy echo. One of the two, not both.

**Regression scenarios:**
- *Positive:* `manage_livestock action=hoof_trim skill=1` with the chosen policy → either `VALIDATION_ERROR` with an explicit reason, or OK with `ignoredArgs:['skill']`, never a silent honour.
- *Negative:* no route lets caller `skill` substitute for `routineOperatorSkill`'s state lookup.

---

## F12-07 — Low — sheep/guardian-dog tools exposed before any livestock exists

**Evidence class:** source-verified.

**Where:** `src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS` does not include `shear_wool`, `perform_species_chore`, `register_species_detail`, `get_species_status`, `manage_predation`, `manage_pasture`, `manage_herd_work`, etc.; and `shear_wool` has no `available` predicate.

**What is wrong:** `shear_wool` (order 148, `crop-animal-expansion.ts`) is visible on a farm with no livestock and returns `UNKNOWN_HERD`. This is discoverability noise, not a safety hole.

**Fix:** add `shear_wool` to `LIVESTOCK_ONLY_TOOLS` and/or add `available: (state) => state.livestock.some((h) => h.speciesId === 'sheep')` on its tool entry; optionally extend the same for `perform_species_chore`/`register_species_detail`.

**Regression scenarios:**
- *Positive:* no-livestock opening → `shear_wool` absent from `availableToolsForState`; after buying sheep it appears.
- *Negative:* a pre-existing `WOOL-…` lot without a herd keeps `sell_product` visible so the lot is never stranded (the existing `sell_product` carve-out in `availableToolsForState` must not be broken).

---

## F12-08 — Low — direct `fec_test` / `drench` have no species gate

**Evidence class:** source-verified.

**Where:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`.

**What is wrong:** the sheep aliases (`famacha_score`, `scrapie_tag`) correctly reject non-sheep, but `fec_test` and `drench` themselves run for any species (including dogs), and `fec_test` can be billed on a guardian-dog herd.

**Fix:** add an explicit species gate for `fec_test`/`drench` (e.g. ruminant/livestock species allowed, `working_dog` refused with `WRONG_SPECIES`).

**Regression scenarios:**
- *Positive:* `manage_livestock action=fec_test` on a guardian-dog herd → `WRONG_SPECIES`, no cash posted.
- *Negative:* on sheep it still records a seeded FEC and returns `drenchAdvised`.

---

## F12-09 — Low — stale documented wool constant disagrees with the live shearing authority

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD` (`3.5`, zero callers in `src/` and `tests/`) versus `src/farmbench/engine/livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING` (`8`, used by `shearingYield`). `lat.md/livestock-systems.md` publishes `WOOL_KG_PER_HEAD (3.5 kg per head)` as the wool economics.

**What is wrong:** the documented wool yield is not the value the engine uses, and the documented constant has no live caller. An agent reading the design doc and one reading `get_herd_status`'s `wool.clipLb` (8 lb/head) see different numbers. 3.5 kg ≈ 7.7 lb, so the intent was probably to convert, but no conversion exists.

**Fix:** pick one authority — either derive `WOOL_LB_PER_SHEEP_SHEARING` from `WOOL_KG_PER_HEAD / KG_PER_LB` in `livestock-husbandry.ts` (or move the constant into a shared module) and update `lat.md`, or delete the unused `WOOL_KG_PER_HEAD` and correct the doc.

**Regression scenarios:**
- *Positive:* one exported constant drives the clip and the observation `wool.clipLb`; doc text matches.
- *Negative:* a `head × 8 lb` clip is priced consistently at `113 c/lb × gradeMultiplier`.

---

## Resolved / re-confirmed (no action)

- **F12-01** (species-chore Night wiring): `src/farmbench/engine/labor-system.ts:580` calls `advanceSpeciesChoresNight(next, clock)`, and `advanceSpeciesChoresNight` only acts when `clock.phase === 'night'`; litter decay, brooder expiry, floor-egg aging and missed-chore notices run. Confirmed live.
- **F12-02** (`shearWool` care stamp): `shearWool` calls `recordCareTask(state, herdId, 'shear', clock)` before `applyWoolClip`, and `recordCareTask` writes `care.lastShearYearIndex`/`lastShearDay`, which `shearReliefActive` reads. Confirmed live.
- **`advancePredationNight`** has a Night caller (`labor-system.ts:571`); **`advancePaddocksNight`** has a Night caller (`livestock.ts:452`). Confirmed live.

