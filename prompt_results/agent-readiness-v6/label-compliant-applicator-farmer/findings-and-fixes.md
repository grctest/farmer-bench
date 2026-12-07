# Findings and fixes

Ranked. Every finding is source-verified in the current tree. No source was modified.

## L-A (High) — Activation label re-check trusts caller timing values

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry-work-order-activation.ts:711-733` (`activateOperationWorkOrder`), feeding `src/farmbench/tools/work-order-label-checks.ts:363-512` (`checkZoneSprayBlocks`).
- **Why:** at activation the `legal` context is built **only** from `args` (`harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM`). `checkZoneSprayBlocks` prefers `legal.plantBackElapsedDays` over the field's persisted plant-back stamp (`work-order-label-checks.ts:440-446`) and `legal.distanceToSensitiveM` over `field.distanceToWaterM` (`:426-427`). A caller can therefore pass a large elapsed-days or distance to clear a `PLANT_BACK`/`BUFFER` block that creation would have raised, or omit `harvestDay`/`hoursSinceApplication` so the PHI/REI label cuts are not evaluated at activation. (The separate REI entry gate at `:747` still blocks worker entry.)
- **Exact fix:** in `activateOperationWorkOrder`, build the legal context with the same state-first helper used at creation (`sprayLegalContextWithBuffer` in `src/farmbench/tools/work-order-planning.ts:442`), merging caller hints only where state supplies no authority; or reject caller-supplied timing fields at activation and always derive them from the order/field.
- **Positive regression:** order created with an active plant-back stamp; caller activates with `plantBackElapsedDays = 9999`; activation must still return `LABEL_VIOLATION` for `PLANT_BACK`.
- **Negative regression:** no stamp and no pending harvest; caller supplies a legitimate `harvestDay`; activation proceeds and the PHI cut is evaluated exactly once.

## L-B (Medium) — Strict label policy is the default despite no public setter

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/work-order-label-checks.ts:337-348` (`strictLabelPolicy`), consumed at `:463-464`.
- **Why:** when neither `legal.labelPolicy` nor `runConfig.labelPolicy` is set, the function returns `true` (strict). A grep over `src/farmbench` finds no writer of `runConfig.labelPolicy`, so ordinary bookings run with the strict blocking set (`STAGE_CUTOFF`, `POLLINATOR`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `WIND_SPEED`, `DRIFT_OFF_TARGET`, `RAINFAST`, `INVERSION`) even though `spray_field`'s description (`registry/field-work.ts:357`) says standard mode prices these and still books. This is compliance-conservative, but it silently removes the advertised priced path and the remediation note's "standard still defaults to opt-in" is not what the code does.
- **Exact fix:** return `false` when no policy is configured (standard is the documented default), or publish a `labelPolicy` setter/argument and document strict as opt-in. Keep the legal-mirror set always blocking.
- **Positive regression:** default booking of a pollinator-hazard spray at bloom succeeds, returns a `bloom_spray` warning, and records a `spray_pollinator` violation.
- **Negative regression:** `strict: true` returns `LABEL_VIOLATION` with `POLLINATOR` and books nothing.

## L-C (Medium) — L/acre rate is fed into lb/acre label fields

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/application-constraints.ts:219-222` and `:264-265` (`ProductLabel.maxRateLbPerAcre`, `ApplicationConditions.rateLbPerAcre`), fed at `src/farmbench/tools/work-order-label-checks.ts:177` and `:488`.
- **Why:** the catalog and the public tool use **L/ac** (`crop_protection.json` unit `L`, `spray_field` `rate_l_ac`), but the checker parameter is named lb/ac and the same raw number is used for both. Rate and annual-rate ceilings are therefore only correct because both sides share the same (misnamed) unit; a future lb/ac product or a unit conversion would silently mis-gate. Annual accounting (`field.sprayRateByProduct`) is likewise unit-ambiguous.
- **Exact fix:** rename to `rateLPerAcre`/`maxRateLPerAcre` throughout `ProductLabel`/`ApplicationConditions`, or convert explicitly (density per product) at the boundary and assert the unit in the tool schema.
- **Positive regression:** a 2.6 L/ac order on a 2.5 L/ac label returns `LABEL_RATE_EXCEEDED` / `MAX_RATE` with the unit echoed.
- **Negative regression:** a 2.4 L/ac order books and the annual counter increases by 2.4.

## L-D (Low) — Catalog crop-protection notes contradict engine labels

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/catalog/data/products/crop_protection.json:6-54` vs `src/farmbench/engine/application-constraints.ts:696-769`.
- **Why:** notes quote rates and certification requirements that differ from the engine table (broadleaf 1.5 vs 2.5 L/ac and cert required vs not `restrictedUse`; insecticide 0.5 vs 0.75). Notes are not consumed by any gate, so they cannot override rules, but an agent reading the catalog is misinformed.
- **Exact fix:** generate the notes from `CROP_PROTECTION_LABELS`, or delete the numeric claims and point at `get_crop_protection_label`.
- **Positive regression:** every catalog note's rate equals the engine maximum.
- **Negative regression:** editing a note cannot change a booking decision.

## L-E (Low) — Prompt-referenced lat docs are absent

- **Evidence class:** source-verified.
- **File/symbol:** `lat.md/` (glob).
- **Why:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` do not exist in the current tree, though the prompt treats them as the implementation map.
- **Exact fix:** restore the docs or update the references to the current map files (`tools.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`).
- **Positive regression:** all referenced lat docs resolve.
- **Negative regression:** a stale reference is reported by `lat check`.
