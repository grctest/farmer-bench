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


---

## Implementation status (2026-12-31)

All open findings in this report are implemented and verified with targeted tests. No finding is left partially implemented or deferred.

### F12-03 — High — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/engine/herd-work.ts`: new shared `applyDrenchProtocol` (`DrenchProtocolInput`, `DrenchProtocolResult`), `runDrenchDecision` refactored to call it; resistance accumulator update and `lastDrenchProduct` moved into the shared authority.
  - `src/farmbench/tools/livestock/registry-livestock-parasites.ts`: `handleParasiteActions` drench branch now calls `applyDrenchProtocol`, so product-rule lookup, species match, `assessTreatmentPrecision`, published `defaultWithdrawalTicks`, resistance accumulator, `fecEpg` clean-out and paddock load clear are identical to the mustered path.
- **Behavior change:** direct `drench` now rejects unknown products (`VALIDATION_ERROR`), wrong-species products (`PRODUCT_SPECIES_MISMATCH`) and restricted products without a live vet script (`VET_SCRIPT_REQUIRED`), and returns the product rule's `withdrawalTicks` instead of hardcoded 48.
- **Tests / evidence:** `tests/unit/agent-readiness-v6-small-ruminant-sheep-lamb-farmer.test.ts` (`F12-03` suite: restricted refusal, unknown/mismatch refusal, targeted clean-out + 48-tick withdrawal + resistance accumulator, mustered parity). `tests/unit/engine/livestock-breeding-health.test.ts` and `tests/unit/engine/livestock-husbandry-reproduction.test.ts` drench fixtures updated from unknown `wormer-b` to published `wormer`.

### F12-04 — Medium — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/engine/livestock-husbandry.ts`: new `sheepShearGate` used by `applyWoolClip`.
  - `src/farmbench/tools/registry/animal-care.ts`: `husbandry_task` checks `sheepShearGate` before any cost/care mutation; the `applyWoolClip` result code is now also checked defensively.
- **Behavior change:** a repeat `husbandry_task task=shear` on a flock already shorn this year returns `ALREADY_SHEARED` with no cash debit, no duplicate care record and no second wool lot.
- **Tests / evidence:** `F12-04` suite in `tests/unit/agent-readiness-v6-small-ruminant-sheep-lamb-farmer.test.ts` (second shear refused, cash unchanged, one `WOOL-` lot).

### F12-05 — Medium — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/engine/care.ts`: new `footTrimHandledThisDay` checking `foot_trim` care records, same-day routine `hoof_trim` procedure records and same-day species `hoof_check` stamps.
  - `src/farmbench/engine/routine-husbandry.ts`: `applyRoutineProcedure` consults the guard and records a `foot_trim` care task on successful `hoof_trim`.
  - `src/farmbench/engine/species-husbandry.ts`: `performSpeciesChore` consults the guard for `hoof_check`.
  - `src/farmbench/engine/herd-work.ts`: `runHoofTrimSession` consults the guard.
  - `src/farmbench/tools/registry/animal-care.ts`: `husbandry_task` consults the guard before charging for `foot_trim`.
- **Behavior change:** same-day cross-path hoof care now returns `PRECONDITION_FAILED` with no charge; the routine procedure also stamps the shared `foot_trim` duty.
- **Tests / evidence:** `F12-05` suite in `tests/unit/agent-readiness-v6-small-ruminant-sheep-lamb-farmer.test.ts` (species chore blocks routine trim; routine trim blocks `husbandry_task foot_trim`).

### F12-06 — Low — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`: removed dead `ignoredArgs: ['skill']` echoes from `routineProcedureHusbandry` and `assistBirthLivestock`.
- **Contract chosen:** `manage_livestock` keeps its closed schema that excludes caller `skill`; `skill` is rejected at the boundary with `VALIDATION_ERROR`, matching `fallbackArgKeysFor` and the existing `w3-schema`/`v6-observation-schema` assertions.
- **Tests / evidence:** `F12-06` suite in `tests/unit/agent-readiness-v6-small-ruminant-sheep-lamb-farmer.test.ts`; `tests/unit/w1-routine-skill.test.ts` and `tests/unit/engine/animal-care-expansion.test.ts` updated to the corrected contract.

### F12-07 — Low — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/tools/registry.ts`: added `shear_wool`, `register_species_detail`, `perform_species_chore` and `get_species_status` to `LIVESTOCK_ONLY_TOOLS`.
  - `src/farmbench/tools/registry/crop-animal-expansion.ts`: `shear_wool` now has `available` (a sheep herd exists) and `prerequisite: 'livestock'`.
- **Tests / evidence:** `F12-07` suite in `tests/unit/agent-readiness-v6-small-ruminant-sheep-lamb-farmer.test.ts` (no-livestock state hides the tools; sheep herd shows `shear_wool`; a stranded wool lot keeps `sell_product` visible).

### F12-08 — Low — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/tools/livestock/registry-livestock-parasites.ts`: new `PARASITE_PROGRAMME_EXCLUDED_SPECIES` + `speciesSupportsParasiteProgramme`; `handleParasiteActions` gates both `fec_test` and `drench` with `WRONG_SPECIES` for guardian dogs / bees before any charge.
- **Tests / evidence:** `F12-08` suite in `tests/unit/agent-readiness-v6-small-ruminant-sheep-lamb-farmer.test.ts` (guardian-dog `fec_test` and `drench` refused with no charge; sheep FEC still OK).

### F12-09 — Low — Implemented and verified (already derived in current source)

- **Files / symbols checked:** `src/farmbench/engine/animal-enterprises.ts` already exports `WOOL_KG_PER_HEAD = WOOL_LB_PER_SHEEP_SHEARING * KG_PER_LB` (no longer a stale 3.5 constant), and `lat.md/livestock-systems.md` publishes the derived `8 lb ≈ 3.63 kg` value. No code change was required in this pass; the audit snapshot predated the fix.
- **Tests / evidence:** `F12-09` suite in `tests/unit/agent-readiness-v6-small-ruminant-sheep-lamb-farmer.test.ts`.
