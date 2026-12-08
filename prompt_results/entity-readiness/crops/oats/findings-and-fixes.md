# Oats (`oats`) — findings and fixes

Severity-ranked. Every finding is source-derived; none is runtime-probed. IDs are local to this audit (O-nn).

---

## O-01 — Oats test-weight grade floor is 30 lb/bu, below the published 32 lb/bu band

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-quality.ts#grainTestWeightBand` (~2729-2748), consumed by `harvestGradeForCrop` (~2682) and `topGradeFloorForCrop` (~2677).
- **Claim vs current source:** The prompt says oats grades on a 32 lb/bu basis. For a crop whose published band is a single value (oats min=max=32), `grainTestWeightBand` computes `base = 32`, `derived = 30 + quality*6`, and returns `minTestWeightLbPerBu = round(base-2) = 30`. So a 30–31 lb/bu lot is graded US No. 2 rather than `light test weight`, even though the food-grade oats contract requires ≥32 lb/bu (`specialty-contracts.ts:779` obligations).
- **Why it matters:** A sub-spec food-grade lot can look like a sound US No. 2 lot on the lot grade, then be rejected by the specialty gate; the agent sees inconsistent signals and the grade understates the quality defect.
- **Re-verified:** `crop-quality.ts:2698-2749` (`grainTestWeightBand`); oats profile `{min:32,max:32}` at `catalog/data/grain-handling.json:89`; `topGradeFloorForCrop` at `:2677-2680`; `harvestGradeForCrop` at `:2682-2696`. (source-verified)
- **Fix assessment:** Valid as written, needs improvement: clamp the derived test weight to the published band on both sides (`[min,max]`), not just the grading minimum, because `derived = base - 2 + quality*6` can reach 36 lb/bu for oats - above its published 32. Same helper is shared with barley (published 48), so the regression scenario must cover barley.
- **Fix:** In `grainTestWeightBand`, when `published.min === published.max`, set `minTestWeightLbPerBu = published.min` (32 for oats, 48 for barley) instead of `base - 2`; keep the quality-driven `derived` value but clamp it at the published minimum for grading.
- **Positive regression scenario:** A quality-0 oats lot with test weight 30 is graded `light test weight`, matching the contract gate.
- **Negative regression scenario:** A quality-1 corn lot still grades by its 56 lb/bu band and is not accidentally downgraded by the oats clamp.

---

## [INVALIDATED] O-02 — `get_crop_guide` does not publish the oats final-planting deadline

- **Severity:** Low
- **Invalidated (enhancement pass):** current `get_crop_guide` builds `cropGuide` with `finalPlantingDay: finalPlantingDayForCrop(catalogCrop.id)` unconditionally (`src/farmbench/tools/registry/observability.ts:1787`) and returns it at `:1941`. Oats therefore returns day 120. Only the secondary `window` object keeps the sorghum-only branch (`:1673-1675`). The original claim is no longer true.
- **Fix assessment:** Already implemented (in `cropGuide`). Optional cleanup: also drop the sorghum-only duplicate in `window` to avoid two shapes for the same fact.

- **Location (historical):** `src/farmbench/tools/registry/observability.ts` `get_crop_guide` (`window` object, `catalogCrop.id === 'sorghum'` branch); authority `src/farmbench/engine/timing-curves.ts:958` (`FINAL_PLANTING_DAYS.oats = 120`).
- **Claim vs current source (historical):** The guide publishes planting/optimal/harvest windows and `toMaturityGDays`, but only adds `finalPlantingDay` for sorghum. Oats' day-120 deadline (after which coverage is void at 0.7×) is invisible.
- **Why it matters:** The agent cannot plan around the insured deadline from the guide; it must learn it from a refusal or external knowledge. This is material agent friction.
- **Fix:** In `get_crop_guide`, include `finalPlantingDay: finalPlantingDayForCrop(catalogCrop.id)` whenever it is non-null, not only for sorghum.
- **Positive regression scenario:** `get_crop_guide({crop:'oats'})` returns `finalPlantingDay: 120`; barley returns 125.
- **Negative regression scenario:** A crop without a published deadline returns no field rather than `null`.

---

## O-03 — Oats nurse-crop option is not discoverable from the crop guide

- **Severity:** Low
- **Location:** `src/farmbench/engine/intercropping.ts:64` (`INTERCROP_PROFILES.oats_nurse`); `src/farmbench/tools/registry/observability.ts` `get_crop_guide` intercrop note (~2036).
- **Claim vs current source:** The prompt asks that a nurse-crop option be discoverable so the agent can choose it deliberately. `oats_nurse` exists and is persisted via `plantIntercrop` (`intercropping.ts:161`) into `field.intercrop`, but the guide prints only a generic "strip intercrop … true within-row mixing is not modeled" string; it does not enumerate `oats_nurse` or its competition/N-credit profile.
- **Why it matters:** The capability exists but is hidden; an agent will not deliberately choose the nurse role.
- **Re-verified:** `intercropping.ts:64-70` (`oats_nurse`); `observability.ts:2036-2037` (generic intercrop string only). `get_intercrop_status` exposes a planted profile (`tools/registry/intercropping.ts:135-188`) but not the menu. (source-verified)
- **Fix assessment:** Valid as written. Prefer enumerating `INTERCROP_PROFILES` generically over an oats-only special case, so clover/vetch/rye/cover_mix become discoverable too.
- **Fix:** Enumerate `INTERCROP_PROFILES` (id, label, competition factor, N credit) in the guide's intercrop section, or add an `oatsNurse` note when `catalogCrop.id === 'oats'`.
- **Positive regression scenario:** `get_crop_guide({crop:'oats'})` lists `oats_nurse` with its 0.9 competition factor and 20 kg/ha N credit.
- **Negative regression scenario:** Non-cover crops do not claim an interseed option they do not have.

---

## O-04 (Corrected) — Oats "high airflow required" storage note is not enforced as an aeration requirement

- **Severity:** Low
- **Location:** `src/farmbench/catalog/data/grain-handling.json` (oats `handling_notes` at `:91`); `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` (~809), `#mycotoxinCoefficientForProfile`.
- **Correction (enhancement pass):** the original premise is wrong: "high airflow is required due to tight packing" is the `winter_wheat` note (`grain-handling.json:69`). The oats note is "Hull protection is limited; mold risk is high when warm, and grain flows poorly through augers and legs" (`:91`). The finding's mechanism still holds - aeration is generic, with no oats-specific hours gate - but it is not keyed to a documented oats airflow requirement.
- **Claim vs current source:** The oats low test weight (32) and safe max (13) do raise the mycotoxin coefficient (~1.8× corn), so mould risk is real. But there is no oats-specific aeration-hours requirement; the note is advisory text.
- **Why it matters:** The agent is told mould risk is high when warm but nothing in the engine requires aeration; a player who never aerates pays only the generic mould curve.
- **Fix:** In `grainStorageRiskReadout`/Night spoilage, when the handling profile is oats and moisture is above safe max, apply a documented `MOULD_RISK_HIGH` multiplier unless `storageAirForDay` recorded aeration hours; surface an enabling-tool notice.
- **Positive regression scenario:** A wet oats lot with no aeration spoils faster than the same lot aerated to equilibrium.
- **Negative regression scenario:** A dry oats lot is unaffected and corn's calibration is unchanged.

---

## Observation (not ranked as a defect)

- **O-05:** The default `standardMoisturePct = 15.5` in `harvest.ts#moistureDiscountCents` is not the oats 13% ideal. The harvest grade path uses 13% via `grainMoistureBandsForCrop`, but any caller that uses the default would under-discount oats. Recorded as a unit-default observation pending a caller audit.
- **O-05 re-check (enhancement pass):** still an observation, not promoted - `moistureDiscountCents` is a preview-only per-point estimate (`get_crop_guide` says so in its moisture note); the settlement path uses the elevator terms and persisted lot moisture, so no live oats caller was found that relies on the 15.5 default. (source-verified)

---

## Enhancement pass summary

| ID | Disposition | Severity now | Fix assessment |
|---|---|---|---|
| O-01 | Confirmed | Medium | Valid; needs improvement - clamp the derived test weight to the published band on both sides; shared with barley |
| O-02 | Invalidated (`cropGuide.finalPlantingDay` is published for every crop, `observability.ts:1787`) | Low | Already implemented |
| O-03 | Confirmed | Low | Valid; prefer a generic `INTERCROP_PROFILES` listing |
| O-04 | Corrected (the "high airflow" note is winter_wheat's, not oats') | Low | Valid mechanism; retitle to the oats mould-risk note |
| O-05 | Observation re-checked, not promoted | - | n/a |

New findings: none. Superseded: none. Needs-runtime: none new (all runtime behaviour remains not re-probed).
