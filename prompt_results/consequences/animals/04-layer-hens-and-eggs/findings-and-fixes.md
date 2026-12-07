# Findings and fixes — layer hens and eggs

Counts: Critical 0 · High 0 · Medium 2 · Low 2.

## Resolved since prior audit

No prior audit artifacts exist under `prompt_results/consequences/animals/04-layer-hens-and-eggs/`
(the directory was empty at start), so there is nothing to mark resolved or still-open.

---

## F04-01 — Floor-egg degradation ignores actual coop temperature

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`
  → `floorEggNightPatch` (:874) passes `FLOOR_EGG_COOP_TEMP_C` (constant `20`, :70);
  consumed by `src/farmbench/engine/poultry.ts#floorEggDegradationFor` (:553, warm term :568-570).
- **Why it matters:** the warm-weather acceleration branch is dead in practice: it is fed a
  fixed 20 °C regardless of the persisted `speciesDetail.brooderTempC` or any coop
  temperature. A hot coop therefore does not accelerate egg breakage/contamination, so the
  advertised temperature consequence is not state-driven.
- **Exact fix:** in `floorEggNightPatch`, replace the constant with the herd's live
  temperature, e.g. `herd.speciesDetail?.brooderTempC ?? FLOOR_EGG_COOP_TEMP_C`, or add a
  persisted `coopTempC` written by the brooder/ventilation path and pass it here.
- **Positive regression:** set `brooderTempC = 34`, age floor eggs one night →
  `floorEggBrokenPct`/`floorEggContaminationPct` strictly greater than at 20 °C.
- **Negative regression:** at `brooderTempC = 20` (or absent), the patch equals today's
  output exactly.

## F04-02 — Cold-chain failure is unobservable when `holdingTempC` is unstamped

- **Severity:** Medium
- **Evidence class:** source-verified (default), not verified (who stamps the field)
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`
  egg-lot loop (:1030-1032): `warm = (stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C) > EGG_SAFE_STORAGE_TEMP_C`.
- **Why it matters:** absence of a holding temperature is treated as safe, so a lot stored
  warm but never stamped can never be haircut or spoiled. I could not verify in this
  environment that any writer populates `storageQuality.holdingQuality`; if none does, the
  `EGG_SAFE_STORAGE_TEMP_C` cold-chain gate is effectively unreachable for warm storage.
- **Exact fix:** stamp `holdingTempC` at lot creation (the egg warm/storage path) from real
  storage or coop temperature; if genuinely unknown, treat it as unknown and downgrade rather
  than defaulting to safe.
- **Positive regression:** create a lot with `holdingTempC = 20`, advance 7 nights → grade `B`,
  `EGG_COLD_CHAIN` notice.
- **Negative regression:** lot stamped at 5 °C stays grade `A` until `EGG_STALE_DAYS`.

## F04-03 — Stale symbol reference `allocateSequentialShares`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** prompt/audit map cites `livestock-reserves.ts#allocateSequentialShares`;
  the file only exports `allocateProportionalShares` (`src/farmbench/engine/livestock-reserves.ts:513`).
- **Why it matters:** a stale name in the design map sends readers to a non-existent symbol.
- **Exact fix:** update the reference to `allocateProportionalShares`.
- **Positive regression:** grep finds the cited symbol.
- **Negative regression:** no stale alias remains.

## F04-04 — `eggChoreGrade` is module-private despite being a cited symbol

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#eggChoreGrade` (:90) is
  declared `function eggChoreGrade(...)`, not `export function`.
- **Why it matters:** it is the settled grade authority for egg lots, but it cannot be imported
  or validated externally; docs that link it as a public symbol are misleading.
- **Exact fix:** either `export` it, or update references to describe it as internal with
  `performSpeciesChore` as the public entry point.
- **Positive regression:** the grade for a flock with shell <80 is `B` and range housing is
  `free-range A`.
- **Negative regression:** a confinement flock with shell ≥80 grades `A`, not `free-range A`.
