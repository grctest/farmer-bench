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
- **Re-verified:** `FLOOR_EGG_COOP_TEMP_C = 20` (`species-husbandry.ts:70`, whose comment
  says "no live thermometer is persisted") is passed at `:874`; the warm acceleration is
  `WARM_WEATHER_ACCELERATION * clamp((temp - 15) / 25)` at `poultry.ts:568-570`
  (source-verified). Both `herd.brooderTempC` and `herd.speciesDetail.brooderTempC` exist
  as persisted seams (`state/herd-state.ts:79,314`), so the fix has a real source.
- **Exact fix:** in `floorEggNightPatch`, replace the constant with the herd's live
  temperature, e.g. `herd.speciesDetail?.brooderTempC ?? FLOOR_EGG_COOP_TEMP_C`, or add a
  persisted `coopTempC` written by the brooder/ventilation path and pass it here.
- **Positive regression:** set `brooderTempC = 34`, age floor eggs one night →
  `floorEggBrokenPct`/`floorEggContaminationPct` strictly greater than at 20 °C.
- **Negative regression:** at `brooderTempC = 20` (or absent), the patch equals today's
  output exactly.

## F04-02 — Cold-chain failure is unobservable when `holdingTempC` is unstamped

- **Severity:** Medium
- **Evidence class:** source-verified (corrected: no egg-lot writer stamps the field)
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`
  egg-lot loop (:1030-1032): `warm = (stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C) > EGG_SAFE_STORAGE_TEMP_C`.
- **Why it matters:** absence of a holding temperature is treated as safe, so a lot stored
  warm but never stamped can never be haircut or spoiled. I could not verify in this
  environment that any writer populates `storageQuality.holdingQuality`; if none does, the
  `EGG_SAFE_STORAGE_TEMP_C` cold-chain gate is effectively unreachable for warm storage.
- **Corrected (evidence completed):** no writer stamps `holdingTempC` on egg lots. The
  egg lot created by `collect_eggs` writes only `storedYearIndex`/`storedDay`
  (`species-husbandry.ts:438-441`); every `holdingTempC` writer is a crop/flower storage
  path (`tools/registry/storage.ts:1337-1383,2456,2570`, `crop-quality.ts:906,1047`,
  `infrastructure-assets.ts:354`). The only egg reader is `species-husbandry.ts:1031`,
  so the warm branch is unreachable, not merely unproven. (source-verified)
- **Exact fix:** stamp `holdingTempC` at lot creation (the egg warm/storage path) from real
  storage or coop temperature; if genuinely unknown, treat it as unknown and downgrade rather
  than defaulting to safe.
- **Positive regression:** create a lot with `holdingTempC = 20`, advance 7 nights → grade `B`,
  `EGG_COLD_CHAIN` notice.
- **Negative regression:** lot stamped at 5 °C stays grade `A` until `EGG_STALE_DAYS`.

## F04-03 (Low, corrected) — Stale symbol reference `allocateSequentialShares`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** prompt/audit map cites `livestock-reserves.ts#allocateSequentialShares`;
  the file exports both `allocateProportionalShares` (`src/farmbench/engine/livestock-reserves.ts:513`)
  and `allocateSequentialShares` as a deprecated alias (`:546-548`).
- **Correction:** the original claim "the file only exports allocateProportionalShares" and
  "a stale name ... sends readers to a non-existent symbol" is wrong: the alias exists at
  `livestock-reserves.ts:548` (`export const allocateSequentialShares = allocateProportionalShares`),
  marked `@deprecated` at `:546-547`. The real issue is that the design map names a
  deprecated alias whose behaviour is proportional, not id-ordered.
- **Why it matters:** a reader trusting the old name expects id-order preference; the
  implementation shares scarce feed/water pro-rata.
- **Exact fix:** update the reference to `allocateProportionalShares`; keep the alias only
  for compatibility.
- **Positive regression:** grep for the cited symbol finds the live allocator.
- **Negative regression:** a caller importing the old name still gets the proportional result.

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

## Enhancement pass summary

| ID | Original severity | Disposition | Note |
|---|---|---|---|
| F04-01 | Medium | Confirmed | Constant 20 C at `species-husbandry.ts:70,874`; warm term `poultry.ts:568-570` |
| F04-02 | Medium | Corrected | No egg-lot writer stamps `holdingTempC`; warm branch unreachable |
| F04-03 | Low | Corrected | Alias exists (deprecated) at `livestock-reserves.ts:548` |
| F04-04 | Low | Confirmed | `eggChoreGrade` private at `species-husbandry.ts:90` |

Counts: confirmed 2 / corrected 2 / invalidated 0 / new 0. Runtime was not re-probed;
all dispositions are source-verified.
