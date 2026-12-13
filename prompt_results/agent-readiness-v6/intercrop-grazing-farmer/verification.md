# Verification - intercrop-grazing farmer

## What was done

- Read the non-test `lat.md/` docs, `README.md` and `CHANGELOG.md`.
- Traced the companion-herd seam in current source: tool entries, planting, grazing and paddock math, termination, herd reserves, agronomy competition, observation and NAV.
- Re-derived prior findings: M-60-1 resolved, C-60-1 not reproducible, L-60-1r re-verified. The area-scaled grazing credit (F-60-01) was found from the arithmetic in `grazeCoverCrop` and the NAV feed-reserve bucket.

## What was not done (and why)

- No `bun test`, full `check` chain or `lat check` (re-run rules).
- No live model provider and no dispatcher probe: runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` edits; only this target folder was written.

## Fixed setup record

Seed `1`; ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`); canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); 365-day / 1,460-tick horizon. Recorded for a future authorized probe; none was run.

## Evidence classes

- **source-verified** - all stage rows and findings.
- **committed-artifact**, **runtime-probed** - none.
- **historical** - prior audit ids as hints only.

## Environment limitations

No mount `EIO` encountered.

## Source map

- Tools: `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`.
- Engine: `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`, `#plantIntercrop`, `#grazeCoverCrop`, `#terminateIntercrop`, `#coverTerminationReady`, `#intercropFactor`, `#intercropAlerts`, `#FORAGE_KG_PER_HEAD_DAY`, `#MANURE_KG_PER_HEAD_DAY`, `#MIN_COVER_FORAGE_KG_HA`; `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED`, `#RESIDUAL_MIN_CM`, `#checkRotation`, `#grazePaddock`, `#restPaddockGrowth`, `#PARASITE_DECAY_PER_REST_DAY`, `#manureHandlingEconomics`; `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa`, `#stockingDensityAuHa`, `#overstockingConditionPenalty`; `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `#allocateSequentialShares`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`; `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/manure-application.ts#calculateManureNutrients`.
- Cross-cutting: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Not covered

Runtime dispatcher behavior, seed-level profitability and full-year completion were not probed.
