# field_rotation_history findings and fixes

All findings **source-verified**; no runtime probe.

## FH-01 (Medium) - Consecutive-crop penalty is applied twice

- **Where:** `src/farmbench/engine/agronomy.ts` (1992-2005) multiplies `refinedRotationQualityFactor(field.fieldHistory, cropId)` by `zonedRotationPenaltyFactor(field, cropId, yearIndex)`; the factors live in `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (640-679) and `src/farmbench/engine/field-history.ts#rotationAcceptance` (154-215).
- **Why:** both authorities derive from the same harvest history (zone histories are merged into the field series). For a second consecutive corn season the stand pays `0.94 × 0.96 ≈ 0.902`, not the published 0.96; the third pays `0.91 × 0.92`. The documented factors are not the realized factors.
- **Fix:** give each authority a disjoint job (e.g. interval/pathogen in one, weed pressure in the other) or collapse them to one rotation factor; publish the product if layering is intended.
- **Positive regression:** for a given history, the realized management-quality rotation factor equals the sum (or published composition) of the documented factors.
- **Negative regression:** a first-season crop with no history is exactly 1.0 in both authorities, and a legume predecessor still gets exactly one +2% credit.

## FH-02 (Low) - Zone+field history writer is test-only

- **Where:** `src/farmbench/engine/field-history.ts#withFieldAndZoneHistory` (424-455), `#withFieldAndZoneHistoryOncePerCropYear` (460-490); only callers are `tests/unit/engine/zone-persistence.test.ts` (184-217). Live writers: `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` (154-172), `src/farmbench/engine/crop-zone-commit.ts` (1104).
- **Why:** the documented one-entry-per-harvest zone+field writer is not used in production, so docs overstate its role.
- **Fix:** use it in the harvest path or document the two live writers as the authorities.
- **Positive regression:** a doc/test asserts the live writer symbols.
- **Negative regression:** no harvest records two rows for one crop-year.

## FH-03 (Low) - Planting-rotation helpers are test-only

- **Where:** `#plantingRotationQuality` (660-679), `#withPlantingHistoryQuality` (685-701); live: `src/farmbench/engine/agronomy.ts` (1992-2005).
- **Why:** the exported "planting quality" helpers are not on the live path; a reader assumes they settle the next stand.
- **Fix:** document them as seeded-history utilities or wire them into the planting commit.
- **Positive regression:** the doc names `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor` as live.
- **Negative regression:** no second penalty is introduced.

## FH-04 (Low) - Strict rotation refusal is unreachable

- **Where:** `#rotationAcceptance` (206-214); callers `#plantingRotationQuality` (671-678), `#rotationPenaltyForZoneHistory` (493-510) never pass `policy: 'strict'`; `src/farmbench/tools/registry-work-order-planting.ts` (290-334) only warns.
- **Why:** `ROTATION_REJECTED` and its `enablingTool` advice can never be produced in a run, so the "refused" half of the documented contract is dead.
- **Fix:** pass a configured policy at planting (or remove the strict branch and document warn-only).
- **Positive regression:** under a strict run config, back-to-back potato is refused with `ROTATION_REJECTED` and no state change.
- **Negative regression:** default policy still plants with a priced penalty.
