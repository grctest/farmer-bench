# Verification - lime-and-pH farmer

## What was done

- Read the non-test `lat.md/` docs, `README.md` and `CHANGELOG.md`.
- Traced liming in current source: read tools, soil testing, recommendation, VRA and whole-field application, completion, sufficiency, valuation and settlement.
- Re-derived prior findings; LP-01 kept as partially resolved; LP-02/03 and the staleness residual re-verified.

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

- Tools: `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`soil_test`, `apply_lime`), `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` (`recommend_lime`), `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`order_input`).
- Engine: `src/farmbench/engine/soil.ts#createSoil`, `#applyLime`, `#phQualityFactor`, `#nutrientSufficiency`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `#SOIL_CLASS_YIELD_MULT`, `#LIME_STALE_SEASONS`, `#limeStaleStatus`, `#limeStalenessYieldFactor`, `#soilGradingQualityFactor`; `src/farmbench/engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE`, `#createSoilTestRecord`, `#soilTestResultAvailable`, `#soilTestTurnaroundDays`, `#addSoilTestBusinessDays`, `#assessSoilTestSamplingConditions`, `#interpolateSoilTestIdw`; `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones`, `#limeRecommendationTonsPerAcre`, `#limeRecommendationsByZone`, `#applyVariableRatePrescription`, `#applyVariableRateToField`; `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`.
- Work orders: `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`, `#createLimeVraWorkOrders`, `#LIME_HOPPER_CAPACITY_KG`, `#LIME_PH_CEILING`; `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`.
- Cross-cutting: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Not covered

Runtime dispatcher behavior, seed-level profitability and full-year completion were not probed.
