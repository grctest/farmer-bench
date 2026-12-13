# Verification - Cherry orchard (`cherry`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current repository ruleset at audit time
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no test suite, full check chain, dispatcher probe or live model provider).
- Method: source-only audit of `/workspace/farmer-bench`; only this target folder and `_rerun/completed.log` were written.

## What was verified

- Identity/catalog exclusion: `PERENNIAL_PROFILES.cherry` (1000 chill, 355-65, 105-165, 5-year bearing, 2Mc/acre, 10,000 lb at 90c), guards, `get_perennial_profiles`, absence from `CROP_IDS`, `isCatalogCropId`, `plant_field` block-field refusal.
- Registry: nine tools once each, unique names, phase availability, dry-run wrapping.
- Establishment: validation, cost authority, one posting, structure/NAV, rollback.
- Training/crop load: factors and consumers, thin validation/window/once-per-year, overload bound.
- Pruning: wrap window, season identity, once-per-season, cost, posting, unpruned penalty, frost recovery.
- Bearing gate/horizon: five-year bearing vs one-year horizon (longest of the five profiles).
- Yield factor: every term and consumer, bounded history, advisory/skipped exclusion.
- Harvest/grade: lot id, field guard, grade thresholds/factors, provisional path (strawberry only).
- Sale/outlets: book-value price, lien guard, grade gate, single posting, inventory consume, donation/forced-sale comparison.
- NAV/removal: value formula, `computeNav` structure bucket, Night wear, resale salvage, same-year charge, structure sale gate, single posting. CH-06 was re-derived: the structures bucket uses the full basis while removal credits worn resale, with the write-down in the environmental-quality bucket; total NAV reconciles.
- Alerts/observation: five alert kinds, severities, window metadata, block card, payback alert.
- Failure/recovery matrix and non-destructive rejections.
- Invariants: block bounds, structure id uniqueness; missing block<->structure linkage.
- Prior IDs re-derived; statuses in `findings-and-fixes.md#Prior findings disposition`.

## What could not be verified

- Any runtime dispatcher success/failure, including exact provider schema acceptance for the four gapped tools.
- An actual cherry harvest/grade/sale: unreachable in a 365-day run (bearing age 5, horizon 1).
- Biennial behaviour across two or more bearing years.
- NAV/cash numbers on a seed and any profitability claim from one seed.
- The prompt's documented age-based salvage claim: none found in `lat.md/`, `README.md`, `CHANGELOG.md`; the registry says "no age adjustment" (`registry/perennial-blocks.ts:441-442`). Not reported as a defect.
- Whether a downstream consumer actually uses the structures bucket alone for collateral or reporting: the bucket mismatch is source-verified, but its external consequence is not runtime-probed.
- Cherry chilling: `VERNALIZATION_REQUIRED_CHILLING_HOURS` (`phenology.ts:134`) is a single 600-hour annual-stand constant; it does not consume the profile's 1000 chill hours (L-04).

## Queries used

- Symbol search over `src`/`tests` for the perennial tools and helpers (profiles, establish/prune/thin/harvest/sale/dispose/remove, factor, history, alerts, view, quality wrapper, disease/skip/injury writers, replant successor, frost gate, `chillHours`).
- Duplicate tool-name and `order:` searches across `src/farmbench/tools/registry/*.ts`.
- Direct reads: `engine/perennial-blocks.ts`, `tools/registry/perennial-blocks.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ JSON), `tools/dry-run.ts`, `runner/tool-validation.ts`, `catalog/schemas.ts`, `catalog/crops.ts`, `engine/agronomy.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `registry/observability.ts`, `engine/scoring.ts`, `engine/state/invariants-extra.ts`, `engine/state/field-state.ts`, `engine/machinery.ts`, `engine/finance/structure-wear-night.ts`, `engine/lender.ts`, `registry/structures.ts`, `registry/community.ts`, `registry/market-channels.ts`, `registry/value-added-processing.ts`, `registry/field-work.ts`, `engine/water-operations.ts`, `engine/water-rights.ts`, `engine/phenology.ts`, `engine/crop-quality.ts`, `lat.md/crops.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `README.md`, `CHANGELOG.md`.

## Environment limitations

- One broad shell `grep` over the registry directory exceeded its 120s command timeout on the workspace mount; it was rerun as targeted searches. No path returned EIO and no evidence was skipped or fabricated.

## Evidence-class summary

- source-verified: every claim in this audit.
- committed-artifact: design-intent/doc claims only.
- runtime-probed: none.
- historical: prior IDs used only as re-check suggestions.
