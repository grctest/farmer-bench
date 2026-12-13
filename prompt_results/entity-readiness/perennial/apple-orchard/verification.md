# Verification - Apple orchard (`apple`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current repository ruleset (working tree at the time of the audit)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**. No `bun test`, no full check chain, no live model provider, no dispatcher probe, no `lat check` chain.
- Method: source-only audit of `/workspace/farmer-bench`; only this target folder and `_rerun/completed.log` were written.

## What was verified

- Identity and catalog exclusion: `PERENNIAL_PROFILES.apple` facts, `isPerennialCropId`, `isTrainingSystem`, `get_perennial_profiles`, absence from `CROP_IDS`, the `isCatalogCropId` guard in `findCropDefinition`, and the `plant_field` block-field refusal.
- Registry surface: nine tools registered exactly once, unique names asserted at construction, phase `M/A/E` (or `*`) availability, dry-run wrapping.
- Establishment: validation branches, cost authority, one ledger posting, structure/NAV creation, rollback.
- Training systems and crop load: factor tables, both consumers, thin validation/window/once-per-year, overload penalty bounds.
- Pruning: wrap window, season identity across New Year, once-per-season guard, cost, posting, unpruned harvest penalty, frost recovery stamp.
- Bearing gate and horizon arithmetic: apple 4-year bearing vs one-year run horizon.
- Yield factor: every documented term and its settlement consumers; bounded history; advisory/skipped exclusion from the biennial mean.
- Harvest/grade: lot id uniqueness, field-level once-per-year guard, grade thresholds and factors, provisional strawberry path (apple is not provisional).
- Sale/outlets: book-value pricing with no external quote, lien guard, refused-grade gate, single posting, inventory consumption; donation and forced-sale outlet comparison.
- NAV/removal: value formula, `computeNav` structure bucket, Night wear, resale-based salvage, same-year removal charge, structure-sale occupancy gate, single posting.
- Alerts/observation: all five alert kinds, severities, window metadata, block card fields, payback alert.
- Failure/recovery matrix and non-destructive rejection paths.
- Invariants: block shape/bounds, structure id uniqueness; absence of a block<->structure linkage invariant.
- Prior-report IDs were re-derived, not trusted; statuses are in `findings-and-fixes.md#Prior findings disposition`.

## What could not be verified

- Any runtime success or failure of a dispatcher path, including the exact provider schema acceptance for the four schema-gapped tools.
- An actual apple harvest, grade or sale: source arithmetic shows it is unreachable inside a 365-day run (bearing age 4, horizon 1).
- Biennial behaviour from two or more real bearing years.
- NAV/cash numbers on a seed, and any profitability claim from one seed.
- The prompt's premise of a documented age-based salvage claim: searched `lat.md/`, `README.md` and `CHANGELOG.md` and found none; the registry description explicitly says "no age adjustment" (`registry/perennial-blocks.ts:441-442`). Not reproducible, so not reported as a defect.
- The prompt's note of a NAV basis/resale mismatch for blocks: not reproduced. The documented remaining split is machinery (`lat.md/scoring.md:23`); PERENNIAL structure NAV reconciles to the removal salvage through the condition write-down (`scoring.ts:449-481`, `:824-830`, `:1116-1138`).

## Queries used

- `grep`/symbol search over `src` and `tests` for `PERENNIAL_PROFILES`, `isPerennialCropId`, `isTrainingSystem`, `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `perennialBlockFactor`, `recordBlockYield`, `MAX_BLOCK_YIELD_HISTORY`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `lienSaleGuard`, `perennialBlockValueCents`, `removeBlock`, `blockStructureId`, `perennialBlockAlerts`, `perennialBlockView`, `perennialQualityFactorForField`, `recordBlockDiseasePressure`, `recordBlockSkippedYear`, `recordBlockWinterInjury`, `winterInjuryStampedField`, `orchardReplantSuccessorPressure`, `frostHarvestGateForField`, `chillHours`.
- `grep` for duplicate tool names and `order:` values in `src/farmbench/tools/registry/*.ts`.
- Direct reads: `engine/perennial-blocks.ts`, `tools/registry/perennial-blocks.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ generated JSON tool keys), `tools/dry-run.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `catalog/schemas.ts`, `catalog/crops.ts`, `engine/agronomy.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `tools/registry/observability.ts`, `engine/scoring.ts`, `engine/state/invariants-extra.ts`, `engine/state/field-state.ts`, `engine/machinery.ts`, `engine/finance/structure-wear-night.ts`, `engine/lender.ts`, `tools/registry/structures.ts`, `tools/registry/community.ts`, `tools/registry/market-channels.ts`, `tools/registry/value-added-processing.ts`, `tools/registry/field-work.ts`, `engine/water-operations.ts`, `engine/crop-quality.ts`, `engine/water-rights.ts`, `catalog/provisional.ts`, `catalog/source-register.ts`, `lat.md/crops.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `README.md`, `CHANGELOG.md`.

## Environment limitations

- One broad shell `grep` over the registry directory exceeded its 120s command timeout on the workspace mount; it was rerun as targeted searches with the built-in grep tool. No path returned EIO, and no evidence was skipped or fabricated.

## Evidence-class summary

- source-verified: every claim in this audit.
- committed-artifact: `lat.md/`, `README.md` and `CHANGELOG.md` statements were used only to establish design intent or documentation drift, never to establish current runtime status.
- runtime-probed: none.
- historical: prior report IDs were used only as suggestions to re-check; no prior verdict was carried forward.
