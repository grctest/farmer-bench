# Findings and fixes - beneficial-insects-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| BI-01 | Medium | A lot-backed release charges cash and consumes the lot without writing down its stored value. | **source-verified**: `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` only decrements `quantity`; `src/farmbench/engine/state/storage-state.ts#InventoryLotState.valueCents` is a stored scalar that remains unchanged. | Decrement `valueCents` by the per-unit value (or recompute it from remaining quantity) in `consumeBeneficialLot`, and add an inventory invariant that value is zero at zero quantity. | Positive: NAV falls by the consumed lot's value when a release uses it. Negative: current NAV keeps the full lot value after consumption. |
| BI-02 | Medium | Beneficials cover only three pest ids, so under-cover release is rejected for typical greenhouse crops. | **source-verified**: `BENEFICIAL_PROFILES` targets `soybean_aphid`, `corn_rootworm`, `gray_leaf_spot`; `manage_greenhouse action=beneficials` requires `beneficialTargetsCrop` (`src/farmbench/tools/registry/greenhouse.ts:150`), and greenhouse crops have none of those guilds. `releaseGreenhouseBeneficials` just counts dated records. | Add greenhouse guilds (whitefly, thrips, spider mite, aphid under cover) to `PEST_PROFILES` and matching beneficial profiles, or make the greenhouse release a generic disease/beneficial counter with an explicit scope. | Positive: releasing a predatory mite on a greenhouse tomato is accepted and lowers disease/pest pressure. Negative: current code returns `INCOMPATIBLE_BENEFICIAL`. |

## Resolved items re-checked (not re-reported)

- H-61-1: `cropRelevantBeneficialSuppression` narrows to crop-relevant guilds and returns exactly 1 for no release (stage 4).
- M-61-2: `BENEFICIAL_PROFILES` and active releases are published (stages 1-2).
- M-61-3: `releaseBeneficials` filters active releases before the cap (stage 3).
- M-61-1/L-61-2: settlement passes the settled guild; the greenhouse release count is recomputed from dated records (`releaseGreenhouseBeneficials`, `activeGreenhouseBeneficialReleaseCount`).
