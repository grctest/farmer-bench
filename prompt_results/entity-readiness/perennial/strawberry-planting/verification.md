# Verification - Strawberry planting (`strawberry`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current repository ruleset at audit time
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no test suite, full check chain, dispatcher probe or live model provider).
- Method: source-only audit of `/workspace/farmer-bench`; only this target folder and `_rerun/completed.log` were written.

## What was verified

- Identity/catalog exclusion: `PERENNIAL_PROFILES.strawberry` (400 chill, 340-60, 90-150, 1-year bearing, 600kc/acre, 14,000 lb at 110c), guards, `get_perennial_profiles`, absence from `CROP_IDS`, `isCatalogCropId`, `plant_field` block-field refusal.
- Provisional provenance: `FAST_BEARING_PERENNIAL_PROVISIONAL`, provisional/source register rows, 50% haircut read from the source tolerance (not a caller), lot marker and sale passthrough.
- Registry: nine tools once each, unique names, phase availability, dry-run wrapping.
- Establishment: validation, cost authority, one posting, structure/NAV, rollback.
- Training/crop load: factors and consumers, thin validation/window/once-per-year, overload bound.
- Pruning: wrap window, season identity, once-per-season, cost, posting, unpruned penalty, frost recovery.
- Bearing gate/horizon: one-year bearing permits an in-year harvest after the establishment day; the day guard prevents same-day harvest.
- Yield factor: every term and consumer, bounded history, advisory/skipped exclusion.
- Harvest/grade: lot id, field guard, grade thresholds/factors, provisional haircut, bounded record.
- Sale/outlets: book-value price, lien guard, grade gate, single posting, inventory consume, provisional passthrough, donation/forced-sale comparison.
- NAV/removal: value formula, `computeNav` structure bucket, Night wear, resale salvage, same-year charge, structure sale gate, single posting. The NAV/salvage bucket gap is confirmed (M-05).
- Alerts/observation: five alert kinds, severities, window metadata, block card, payback alert.
- Failure/recovery matrix and non-destructive rejections.
- Invariants: block bounds, structure id uniqueness; missing block<->structure linkage.
- Prior IDs re-derived; statuses in `findings-and-fixes.md#Prior findings disposition`.

## What could not be verified

- Any runtime dispatcher success/failure, including exact provider schema acceptance for the four gapped tools.
- The actual in-year harvest day, noise draw, realised grade and sale proceeds on seed 42.
- Biennial behaviour across two or more real bearing years.
- Any profitability claim from one seed; the in-year margin in stage 12 is source arithmetic over a provisional band, not a measured result.
- Whether the 50% haircut is economically right for strawberry: it is a disclosed plan estimate with no variety trial.
- The prompt's documented age-based salvage claim: none found in `lat.md/`, `README.md`, `CHANGELOG.md`; the registry says "no age adjustment" (`registry/perennial-blocks.ts:441-442`). Not reported as a defect.

## Queries used

- Symbol search over `src`/`tests` for the perennial tools and helpers (profiles, establish/prune/thin/harvest/sale/dispose/remove, factor, history, alerts, view, quality wrapper, disease/skip/injury writers, replant successor, frost gate, `chillHours`, provisional constants).
- Duplicate tool-name and `order:` searches across `src/farmbench/tools/registry/*.ts`.
- Direct reads: `engine/perennial-blocks.ts`, `tools/registry/perennial-blocks.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ JSON), `tools/dry-run.ts`, `runner/tool-validation.ts`, `catalog/schemas.ts`, `catalog/crops.ts`, `catalog/provisional.ts`, `catalog/source-register.ts`, `engine/agronomy.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `registry/observability.ts`, `engine/scoring.ts`, `engine/state/invariants-extra.ts`, `engine/state/field-state.ts`, `engine/machinery.ts`, `engine/finance/structure-wear-night.ts`, `engine/lender.ts`, `registry/structures.ts`, `registry/community.ts`, `registry/market-channels.ts`, `registry/value-added-processing.ts`, `registry/field-work.ts`, `engine/water-operations.ts`, `engine/water-rights.ts`, `engine/phenology.ts`, `engine/crop-quality.ts`, `lat.md/crops.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `README.md`, `CHANGELOG.md`.

## Environment limitations

- One broad shell `grep` over the registry directory exceeded its 120s command timeout on the workspace mount; it was rerun as targeted searches. No path returned EIO and no evidence was skipped or fabricated.

## Evidence-class summary

- source-verified: every claim in this audit.
- committed-artifact: design-intent/doc claims only.
- runtime-probed: none.
- historical: prior IDs used only as re-check suggestions.
