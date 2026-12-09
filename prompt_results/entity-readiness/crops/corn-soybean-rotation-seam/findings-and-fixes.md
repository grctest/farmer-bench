# Findings and fixes – corn/soybean rotation seam

No Critical or High defect was found. The seam's core hand-offs are wired. The items below are Medium/Low.

---

## SEAM-01 – Soybean fixation is not applied at harvest settlement; the legume credit is a separate bank

- **Severity:** Medium (mechanism/documentation mismatch; possible N double-count, unproven)
- **Location:** `src/farmbench/engine/crop-nutrients.ts:347` (`settleCropNutrientsAtHarvest` credits fixation only for `alfalfa`); `crop-nutrients.ts:247` (fixation reduces daily soil uptake); `crop-completion-harvest.ts:617-640` (soybean 40 lb/ac credit added to soil)
- **Claim vs current source:** The prompt states `settleCropNutrientsAtHarvest` debits corn N/P/K and `cropNitrogenFixationFraction` credits soybean nitrogen. In source, harvest settlement never applies soybean fixation; instead a separate 40 lb/ac residue credit is banked after settlement, while fixation already spared soil N during growth.
- **Why it matters:** If the growth-time sparing and the residue credit both represent the same fixed N, the pool could be over-credited across a corn→soy→corn sequence; if they represent different N (uptake vs residue), the model is fine but the documentation is wrong. Either way the hand-off is not what the prompt describes.
- **Exact fix:** Either (a) document the two mechanisms explicitly and add an invariant that soil N after a soybean year equals `before − cornRemoval + fixedResidue`, or (b) if double-counting is confirmed, subtract the fixation-spared amount from the residue credit in `crop-completion-harvest.ts` before `applyNutrients`.
- **Positive regression scenario:** Run corn→soy→corn twice with a fixed seed; soil N after each soybean year changes by exactly the documented residue credit, and the following corn's sufficiency reflects it.
- **Negative regression scenario:** A consecutive soybean year must not stack a second credit (`crop-completion-harvest.ts:621` guard); assert the second soybean year adds 0 lb/ac.
- **Re-verified:** `settleCropNutrientsAtHarvest` still credits fixation only for `alfalfa` (`crop-nutrients.ts:346-347`); the soybean 40 lb/ac residue credit is still banked separately after settlement (`crop-completion-harvest.ts:621-640`) (source-verified).

---

## SEAM-02 – Planting-time rotation-quality helper is dead code

- **Severity:** Low
- **Location:** `src/farmbench/engine/field-history.ts:644` (`plantingRotationQuality`), `:669` (`withPlantingHistoryQuality`), `:631` (`PlantingQualityField.initialQuality`)
- **Claim vs current source:** The prompt's stage 3 implies `plantingRotationQuality` gives the soybean year an establishment bonus. It has no caller outside `field-history.ts`; `initialQuality` is never consumed. The live rotation quality is `refinedRotationQualityFactor` (`crop-quality.ts:640`) plus `zonedRotationPenaltyFactor` (`field-history.ts:538`) in `agronomy.ts:2031-2045`.
- **Why it matters:** The capability is covered by the agronomy path, but the dead helper misleads readers and the prompt's stage-3 claim is only partly true.
- **Exact fix:** Remove `plantingRotationQuality`, `withPlantingHistoryQuality` and `initialQuality`, or wire them into planting and delete the agronomy duplicate.
- **Positive regression scenario:** Rotation quality still shifts management quality after planting via the agronomy path.
- **Negative regression scenario:** Removal must not change persisted `FieldState`; a before/after snapshot should be identical.
- **Re-verified:** `plantingRotationQuality` (`field-history.ts:644`) and `withPlantingHistoryQuality` (`:669`) still have no caller outside their own file (source-verified).

---

## SEAM-03 – Prompt caveat CS-01 is stale (continuous-corn penalty now wired)

- **Severity:** Low
- **Location:** `yield.ts:62-90`; `crop-completion-harvest.ts:603-608`
- **Claim vs current source:** The caveat lists CS-01 as open ("no live harvest caller"). Source shows `harvestedYield` receives rotation context and applies `continuousCornFactorForHistory`.
- **Why it matters:** An auditor could waste effort re-proving a resolved item; recorded in `verification.md` as a prior item checked.
- **Exact fix:** Update the caveat/documentation.
- **Positive regression scenario:** A second consecutive corn year yields `< 1.0 ×` the first with identical inputs.
- **Negative regression scenario:** A soybean year between two corn years must restore the factor to 1.0.
- **Re-verified:** `harvestedYield` still applies `continuousCornFactorForHistory` when rotation context is passed (`yield.ts:62-86`), and harvest still passes it (`crop-completion-harvest.ts:603-608`) (source-verified).

---

## Not re-reported (resolved, no regression)

- `withFieldHistory` bounds history to four rows (`field-history.ts:23-40`).
- `settleCropNutrientsAtHarvest` debits corn removal (verified; the soybean-credit half is SEAM-01).
- `FINAL_PLANTING_DAYS` merges canonical RMA profiles (`timing-curves.ts:940-980`).

## Enhancement pass summary

Re-verified against current source; no runtime probe was performed.

| ID | Disposition | Evidence |
|---|---|---|
| SEAM-01 | Confirmed | `crop-nutrients.ts:346-347`; `crop-completion-harvest.ts:621-640` |
| SEAM-02 | Confirmed | `field-history.ts:644`, `:669`; no external caller |
| SEAM-03 | Confirmed | `yield.ts:62-86`; `crop-completion-harvest.ts:603-608` |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 0 new. The overall verdict is unchanged (Partially functional; economic viability not established).

Fixes reviewed: SEAM-01's two alternatives are both valid (document + invariant, or de-duplicate the credit); SEAM-02 and SEAM-03 are cleanup/documentation fixes with no cross-report collision.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-FIELDHIST` - Same-year double crop accepted; ordering still enforced. Source: `engine/field-history.ts; engine/state/invariants-extra.ts`. Test: `tests/unit/engine/enh-field-history-invariant.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
