# Oats (`oats`) — findings and fixes

Severity-ranked. Every finding is source-derived; none is runtime-probed. IDs are local to this audit (O-nn).

---

## O-01 — Oats test-weight grade floor is 30 lb/bu, below the published 32 lb/bu band

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-quality.ts#grainTestWeightBand` (~2729-2748), consumed by `harvestGradeForCrop` (~2682) and `topGradeFloorForCrop` (~2677).
- **Claim vs current source:** The prompt says oats grades on a 32 lb/bu basis. For a crop whose published band is a single value (oats min=max=32), `grainTestWeightBand` computes `base = 32`, `derived = 30 + quality*6`, and returns `minTestWeightLbPerBu = round(base-2) = 30`. So a 30–31 lb/bu lot is graded US No. 2 rather than `light test weight`, even though the food-grade oats contract requires ≥32 lb/bu (`specialty-contracts.ts:779` obligations).
- **Why it matters:** A sub-spec food-grade lot can look like a sound US No. 2 lot on the lot grade, then be rejected by the specialty gate; the agent sees inconsistent signals and the grade understates the quality defect.
- **Fix:** In `grainTestWeightBand`, when `published.min === published.max`, set `minTestWeightLbPerBu = published.min` (32 for oats, 48 for barley) instead of `base - 2`; keep the quality-driven `derived` value but clamp it at the published minimum for grading.
- **Positive regression scenario:** A quality-0 oats lot with test weight 30 is graded `light test weight`, matching the contract gate.
- **Negative regression scenario:** A quality-1 corn lot still grades by its 56 lb/bu band and is not accidentally downgraded by the oats clamp.

---

## O-02 — `get_crop_guide` does not publish the oats final-planting deadline

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/observability.ts` `get_crop_guide` (`window` object, `catalogCrop.id === 'sorghum'` branch); authority `src/farmbench/engine/timing-curves.ts:958` (`FINAL_PLANTING_DAYS.oats = 120`).
- **Claim vs current source:** The guide publishes planting/optimal/harvest windows and `toMaturityGDays`, but only adds `finalPlantingDay` for sorghum. Oats' day-120 deadline (after which coverage is void at 0.7×) is invisible.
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
- **Fix:** Enumerate `INTERCROP_PROFILES` (id, label, competition factor, N credit) in the guide's intercrop section, or add an `oatsNurse` note when `catalogCrop.id === 'oats'`.
- **Positive regression scenario:** `get_crop_guide({crop:'oats'})` lists `oats_nurse` with its 0.9 competition factor and 20 kg/ha N credit.
- **Negative regression scenario:** Non-cover crops do not claim an interseed option they do not have.

---

## O-04 — Oats "high airflow required" storage note is not enforced as an aeration requirement

- **Severity:** Low
- **Location:** `src/farmbench/catalog/data/grain-handling.json` (oats `handling_notes`); `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` (~809), `#mycotoxinCoefficientForProfile`.
- **Claim vs current source:** The prompt requires that the high-airflow/mould note be a real storage-quality driver. The oats low test weight (32) and safe max (13) do raise the mycotoxin coefficient (~1.8× corn), so mould risk is real. But there is no oats-specific aeration-hours requirement; aeration is a generic action and the note itself is advisory text.
- **Why it matters:** The agent is told "high airflow required" but nothing in the engine requires it; a player who never aerates pays only the generic mould curve, which may understate the documented oats risk.
- **Fix:** In `grainStorageRiskReadout`/Night spoilage, when the handling profile is oats and moisture is above safe max, apply a documented `HIGH_AIRFLOW_REQUIRED` multiplier unless `storageAirForDay` recorded aeration hours; surface an enabling-tool notice.
- **Positive regression scenario:** A wet oats lot with no aeration spoils faster than the same lot aerated to equilibrium.
- **Negative regression scenario:** A dry oats lot is unaffected and corn's calibration is unchanged.

---

## Observation (not ranked as a defect)

- **O-05:** The default `standardMoisturePct = 15.5` in `harvest.ts#moistureDiscountCents` is not the oats 13% ideal. The harvest grade path uses 13% via `grainMoistureBandsForCrop`, but any caller that uses the default would under-discount oats. Recorded as a unit-default observation pending a caller audit.
