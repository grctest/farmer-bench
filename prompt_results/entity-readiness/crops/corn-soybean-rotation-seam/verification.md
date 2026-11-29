# Verification — Corn to soybean rotation seam

## Evidence boundary

- Persona context recorded: seed `farmbench-entity-audit-corn-soybean-rotation-seam`, ruleset `standard`, opening scenario `standard`, horizon 365 days. No dispatcher probe (`runtime-probed: NOT RUN`); no `bun test`, check chain or live model provider.
- Direct reads of current `src/farmbench/**`, non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`; `plans/` and `deferred/` excluded.
- Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: NOT RUN**.
- Previous committed deliverables in this folder were read to preserve finding IDs and suggest probes; each claim was re-derived from current source.

## Source checks performed

- History: `src/farmbench/engine/field-history.ts:17-29,37-62,65-89,107-157,567-601`, `engine/crop-completion.ts:1330`, `engine/crop-completion-harvest.ts:157,181`, `engine/crop-operations.ts:1117`.
- Penalty: `src/farmbench/engine/yield.ts:45-86,326-340`; sole production call site `src/farmbench/engine/crop-completion-harvest.ts:539-543` (three arguments).
- Quality/acceptance: `src/farmbench/engine/crop-quality.ts:606-611,1395-1409,1358-1385`, `engine/field-history.ts#zonedRotationPenaltyFactor`.
- Nutrients: `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`, `engine/nutrient-demand.ts#cropNitrogenFixationFraction:522`, `engine/crop-completion-harvest.ts:544-565`, `engine/crop-zones.ts#legumeNCreditForCrop`.
- Timing/scoring: `engine/timing-curves.ts:906-940,969-979`, `engine/calibrated-finance.ts#RMA_CROP_PROFILES`, `engine/scoring.ts:968`, `engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/plan-prompts.md#Crop entities`, `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/land-water.md#Crop history and rotation`, `lat.md/nutrient-herd-detail.md#Timing and retention`, `lat.md/entity-readiness-implementation.md#Scope of the changes`, root `README.md`/`CHANGELOG.md`.


## Reproducibility boundary

Source-only reasoning can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility; it cannot establish dispatcher success, a specific seed's profitability, or that a committed artifact still behaves identically. No such claim is made.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only `prompt_results/entity-readiness/crops/corn-soybean-rotation-seam/` was rewritten.
