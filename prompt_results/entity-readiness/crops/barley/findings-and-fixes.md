# Barley (`barley`) — findings and fixes

Severity-ranked. Every finding is source-derived; none is runtime-probed. IDs are local to this audit (B-nn).

---

## B-01 — Malting grade is decided on field harvest moisture and is unrecoverable after drying

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:749-798` (`maltingBarleyQuality` call at ~773-783, `moisturePct: harvestMoisturePct ?? 12`); `src/farmbench/engine/crop-quality.ts:1888` (`maltingBarleyQuality` rejects moisture >13.5); `src/farmbench/engine/grade-discounts.ts:91` (`worstGrade`).
- **Claim vs current source:** The prompt says the agent harvests at 12.5–13% moisture and the malting contract requires ≤13.5%. Current source evaluates malting at harvest using `harvestMoisturePct`, the field moisture, which the barley profile says is typically 16–20%. Any value >13.5 yields `grade: 'feed'` with reason "moisture above malting storage limit". That `feed` grade is merged via `worstGrade` into the lot's persisted grade. `grainGradeAfterDrying` only upgrades the literal `'high moisture'` grade, so drying the lot to 12.5% never restores `malting`.
- **Why it matters:** The advertised dual malting/feed market is effectively dead for a normally-timed harvest; the malting premium is unreachable even with perfect protein and germination. This is economically material and misleading.
- **Fix:** Defer the malting moisture test to post-drying/sale: either grade on the stored lot moisture in `settledLotPriceCents` (which already has the lot's dried moisture), or at harvest pass the post-drying target/`settledHarvestMoisturePct` only for the moisture term while keeping protein/germination checks, and let `grainGradeAfterDrying` promote `feed`→`malting` when the dried lot meets the spec.
- **Positive regression scenario:** A barley lot harvested at 18% with protein 10.5% and germination 97%, dried to 12.5%, grades `malting` at sale and earns the 150¢ premium.
- **Negative regression scenario:** A lot with protein 13.5% or DON ≥50 is still refused to feed/sample after drying.
- **Improved fix:** Prefer the settlement-side promotion over passing a drying target at harvest: keep the harvest grade conservative, persist protein/germination/DON on the lot, and promote `feed`→`malting` only in `settledLotPriceCents` when the lot's *persisted* moisture ≤13.5% and the other specs pass. Passing a target at harvest can let an undried lot claim malting before the dryer actually runs. Add a regression that an 18% lot still in the bin does not earn the malting premium.
- **Re-verified:** `crop-completion-harvest.ts:754-788` (call at `:773-778`, `moisturePct: harvestMoisturePct ?? 12` at `:775`); `crop-quality.ts:1923-1924` (moisture >13.5 → feed); `grade-discounts.ts:91-105` (`worstGrade`); `crop-quality.ts:2756-2769` (`grainGradeAfterDrying` only touches `'high moisture'`) (source-verified).

---

## B-02 — Malting germination uses the planted seed lot, not the harvested grain

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:755` (`resolvedSeedGerminationPct(harvestSeedLot, completedClock)`); `src/farmbench/engine/crop-completion.ts:380` (`resolvedSeedGerminationPct`).
- **Claim vs current source:** Malting germination energy is a property of the harvested grain (affected by sprout damage, DON, storage), but the source passes the planted seed lot's germination (base 96, degraded by seed storage and age). A fresh seed lot therefore always passes the ≥95 gate, and an old seed lot fails it, independent of the crop's actual condition.
- **Why it matters:** The malting gate responds to the wrong state; a sprouted or mouldy lot can pass germination, and a sound lot from older seed can fail.
- **Fix:** Derive the malting germination input from harvested-grain state (`sproutDamagePct`, `donRiskPct`, `storageQuality`, days delayed) via a dedicated `harvestedGrainGerminationPct` helper, and keep seed-lot germination for stand establishment only.
- **Positive regression scenario:** A lot with high sprout damage fails germination and grades feed.
- **Negative regression scenario:** A sound lot from 3-year-old seed still grades malting on grain quality.
- **Re-verified:** `crop-completion-harvest.ts:754-758`; `crop-completion.ts:380`; `crop-quality.ts:2140` (`germinationDecayPctPer30Days` exists as a harvested-grain decay helper) (source-verified).

---

## B-03 — Protein is only recorded on barley N fertilize passes, forcing feed otherwise

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-operations.ts:573-625` (`isNitrogen && field.cropStand?.cropId === 'barley'`); `src/farmbench/engine/crop-completion-harvest.ts:760-795` (undefined `proteinInputs` → `maltingFactor = 0.7`, `maltingGrade = 'feed'`).
- **Claim vs current source:** The prompt says N drives protein and should be managed in a split. But if N is applied pre-plant (before the barley stand exists) or the crop relies on mineralised soil N with no fertilize pass, `field.proteinInputs` is never written. Harvest then takes the "no protein spec" branch and applies a 0.7 value factor and `feed` grade.
- **Why it matters:** A well-managed crop can be punished for a bookkeeping gap rather than its agronomy; pre-plant N is common.
- **Fix:** Record protein inputs for pre-plant N on the field (or fold soil N into a harvest-time `barleyProteinPctFromNitrogen` call when `proteinInputs` is absent) instead of hard-defaulting to feed at 0.7.
- **Positive regression scenario:** Barley with 80 lb/ac pre-plant N and no in-season pass grades on a computed protein (~10.4%) rather than feed.
- **Negative regression scenario:** A genuinely under-fertilized crop still grades feed on low protein.
- **Re-verified:** `crop-operations.ts:567-625` (condition at `:574`, protein write at `:607`); `crop-completion-harvest.ts:759-788` (feed fallback at `:784-788`); `crop-nutrients.ts:132` (`barleyProteinPctFromNitrogen`) (source-verified).

---

## B-04 — Barley test-weight grade floor is 46 lb/bu, below the published 48 lb/bu band

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-quality.ts#grainTestWeightBand` (`:2698-2749`, grain branch `:2729-2748`), `#harvestGradeForCrop` (`:2682-2696`), `#topGradeFloorForCrop` (`:2677-2680`).
- **Claim vs current source:** The published barley test weight is 48 lb/bu. `grainTestWeightBand` returns `minTestWeightLbPerBu = base−2 = 46` for a single-value band, so a 46–47 lb/bu lot can grade US No. 2 rather than `light test weight`.
- **Why it matters:** Same class as oats O-01: the lot grade understates a quality defect that the malting/feed gate may later catch, producing inconsistent signals.
- **Fix:** When `published.min === published.max`, set the grading floor to `published.min` (48 for barley, 32 for oats).
- **Positive regression scenario:** A 47 lb/bu barley lot is graded `light test weight`.
- **Negative regression scenario:** A high-quality corn lot is unchanged.
- **Improved fix:** This branch is shared by every crop with a single-value band (corn 56, soybean 60, wheat 60, oats 32, barley 48), so tightening it changes all of their grade floors. Scope the change deliberately: update the floor and re-baseline the expected grade for a lot 1 lb/bu under each published weight, and add a positive test per crop, not just barley. The oilseed branch (`:2714-2728`) already uses `published.min` and is unaffected.
- **Re-verified:** `crop-quality.ts:2698-2749`; `grain-handling.json:111` (`barley test_weight_lb_per_bu {min:48,max:48}`) (source-verified).

---

## [INVALIDATED] B-05 — `get_crop_guide` does not publish the barley final-planting deadline

- **Severity:** Low (invalidated)
- **Location:** `src/farmbench/tools/registry/observability.ts` `get_crop_guide` (`finalPlantingDay` only for sorghum); authority `src/farmbench/engine/timing-curves.ts:959` (`FINAL_PLANTING_DAYS.barley = 125`).
- **Claim vs current source:** The day-125 deadline after which coverage is void at 0.7× is not shown in the guide.
- **Invalidation:** No longer true. `get_crop_guide` now returns `finalPlantingDay: finalPlantingDayForCrop(catalogCrop.id)` unconditionally for every crop (`observability.ts:1780-1787`; `timing-curves.ts:981-994` resolves `FINAL_PLANTING_DAYS.barley = 125` at `:959`). The sorghum-only branch the original cited is a different sub-object (`observability.ts:1673-1675`, inside the `window` block), not the guide-level field. `get_field_status`/machinery also read the same authority (`observability.ts:147`, `machinery.ts:532-543`).
- **Fix:** Already implemented; no change needed. Keep the positive regression below as a guard.
- **Positive regression scenario:** `get_crop_guide({crop:'barley'})` returns `finalPlantingDay: 125`.
- **Negative regression scenario:** Crops without a deadline (`finalPlantingDayForCrop` returns null) publish `null` rather than a wrong day.

---

## B-06 — Malting drying-air temperature limit (43 °C) is not enforced

- **Severity:** Medium
- **Location:** `src/farmbench/catalog/data/grain-handling.json:113` barley `handling_notes` ("maximum drying-air temperature is 43 C"); `src/farmbench/engine/drying.ts:1467` `MAX_DRYING_AIR_TEMP_C = 60`.
- **Claim vs current source:** The barley profile documents a 43 °C malting drying limit, but the global cap is 60 °C with no malting-specific gate.
- **Why it matters:** An agent can over-heat a malting lot during drying without a distinct refusal, silently destroying malting quality that the model does not track.
- **Fix:** In `dryGrainLot`/`planDryerBatch`, when the lot is barley with a malting programme, cap air temperature at 43 °C and reject/flag above it.
- **Positive regression scenario:** A malting barley drying batch at 50 °C is refused with a specific code.
- **Negative regression scenario:** Feed barley can still dry at 60 °C.
- **Re-verified:** `drying.ts:1460-1486` (`MAX_DRYING_AIR_TEMP_C = 60`; `maxDryingAirTempCForCrop` special-cases only `dry_bean` at 35 °C); `grain-handling.json:113` (source-verified).

---

## Observation (not ranked as a defect)

- **B-07:** A plan's 11.5–13.5% protein spec conflicts with the source `MALTING_PROTEIN_BAND_PCT = {9, 12.5}` (`crop-quality.ts:1862`). The source contract is authoritative; the plan is stale documentation. Not re-read here beyond the source.
- **Re-verified:** `crop-quality.ts:1862` (`MALTING_PROTEIN_BAND_PCT = { min: 9, max: 12.5 }`) (source-verified).

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| B-01 | Confirmed (High); fix strengthened to promote at settlement, not with a harvest-time target |
| B-02 | Confirmed (Medium) |
| B-03 | Confirmed (Medium) |
| B-04 | Confirmed (Medium); fix must be scoped across all single-value-band crops |
| B-05 | **Invalidated** (`get_crop_guide` publishes `finalPlantingDay` for every crop at `observability.ts:1787`) |
| B-06 | Confirmed (Medium) |
| B-07 | Confirmed observation |

Counts: 6 confirmed / 0 corrected / 1 invalidated / 0 new. No new barley-specific defect was found in the re-checked area (malting inputs, grade floors, drying ceiling, protein recording); no speculative findings were added.
