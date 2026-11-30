# Verification (apple orchard block)

No runtime probing, no tests, no lint, no typecheck, no `lat check`, no full check chains, and no live providers were used. All claims below are source-derived; runtime success is never asserted.

## Source checks performed

- Profiles and identity: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`apple` row verified field by field), `#PerennialCropId`, `#isPerennialCropId`, `#isTrainingSystem`, `#TRAINING_SYSTEMS`, `#TRAINING_SYSTEM_FACTORS`, `#MAX_BLOCK_YIELD_HISTORY`; absence from `src/farmbench/catalog/schemas.ts#CROP_IDS`.
- Establishment and NAV: `#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`.
- Care and work: `#pruneBlock` (window, once-per-year, funds, injury-clear), `#thinFruit` (window, range, once-per-year), `#applyBlockWork`, `#inWindow`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `#perennialCapacityGate`, `#chargePerennialHours`, `#careWindowData`, `#PERENNIAL_OWNER_HOURS`.
- Yield and biennial: `#perennialBlockFactor` (age, ×0.85, overload, frost, biennial 0.18, clamp), `#perennialQualityFactorForField`, `#recordBlockYield` (advisory rules), `#recordBlockSkippedYear`, `#backfillSkippedYears`, `#harvestBlock` (NOT_BEARING/ALREADY_HARVESTED/DUPLICATE_LOT, grade ladder, grade factors), `#fastBearingProvisionalHaircutPct` (noted: strawberry-only); `src/farmbench/core/rng.ts#rngPhaseCoordinate`, `#uniform`.
- Sale and removal: `#sellPerennialFruitLot` (book value, QUALITY_REFUSED, lien, INVALID_SALE, FRUIT_FLOWER_LOT_CODE), `#FRUIT_REFUSED_GRADES`, `#FRUIT_QUALITY_REFUSAL_CODE`, `#disposePerennialFruitLot`, `#FRUIT_DISPOSAL_COST_CENTS`, `#removeBlock` (resale basis), `#lienSaleGuard` (via lender); `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; disposal shims in community, value-added-processing, and market-channels registries.
- Observation and weather: `#perennialBlockView`, `#perennialBlockAlerts`; `get_perennial_status` / `get_perennial_profiles`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `#FROST_HARDINESS_PROVISIONAL_CROP_IDS`; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (verified `cropStand`-only); `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure`.
- Zero-caller verification: `recordBlockWinterInjury` referenced only at its definition, factor-consumption, and prune-clearing sites — no weather, Night, or tool caller (repository-wide symbol search).
- Design map: non-test `lat.md/*.md` consulted (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as implementation map), plus root `README.md` and `CHANGELOG.md`; `prompt_results/` treated as historical only.

## Symbols verified (live caller confirmed)

All symbols in the findings "Verified as current" list, plus `recordBlockSkippedYear`, `recordBlockWinterInjury` (defined + consumed, no stamping caller), `FRUIT_REFUSED_GRADES`, `FRUIT_QUALITY_REFUSAL_CODE`, `FRUIT_FLOWER_LOT_CODE`, `FRUIT_DISPOSAL_COST_CENTS`, `disposePerennialFruitLot`, `TRAINING_SYSTEM_FACTORS`, `MAX_BLOCK_YIELD_HISTORY`.

## Year-boundary and replay assertions (source-derived)

- Care stamps, capped history, age, resale, and skipped markers are plain field state; they survive ticks/phases/years by construction.
- Duplicate care/harvest/sale/removal/disposal attempts return codes (`PRECONDITION_FAILED`, `ALREADY_HARVESTED`, `DUPLICATE_LOT`, `SALE_REQUIRES_LIEN_RELEASE`, `QUALITY_REFUSED`) without posting.
- At day 365/730 no reset of care stamps, history, age, condition, or unharvested status exists in source.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 days for multi-year/bearing/removal claims), `realism_v1` where weather seams matter. No probe executed, so no hashes exist.

## Unverified items

- Multi-year dispatcher runs to bearing age (no runtime).
- Nightly structure-wear caller chain (comment-attested; exact scheduler caller not traced).
- Rollover replay equivalence (asserted from keyed guards and state shape, not executed).
- Any economic outcome inside 365 days (impossible by the bearing gate; reported as design, not a defect).
