# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run (`runtime-probed` claims: none). Fixed
settings recorded for any evidence cited: seed 1, standard ruleset,
`buildStartingState(catalog)` opening, 365-day horizon.

## Source symbol anchors

All rows are `source-verified`. Occurrence counts are identifier matches
across `src/**/*.ts`.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` | yes | yes | yes | 11 |
| `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits` | yes | yes | yes | 3 |
| `src/farmbench/engine/nutrient-recommendations.ts#authoritativeCreditedNRecommendation` | yes | yes | yes | 6 |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | 4 |
| `src/farmbench/engine/yield.ts#biologicalYield` | yes | yes | yes | 14 |
| `src/farmbench/engine/strip-trials.ts#stripTrialAlerts` | yes | yes | yes | 3 |
| `src/farmbench/engine/strip-trials.ts#stripTrialYearReady` | yes | yes | yes | 4 |
| `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` | yes | yes | yes | 1 |
| `src/farmbench/engine/soil-test.ts#createSoilTestRecord` | yes | yes | yes | 5 |
| `src/farmbench/engine/soil-test.ts#soilTestResultAvailable` | yes | yes | yes | 25 |
| `src/farmbench/engine/soil-test.ts#soilTestAgeDays` | yes | yes | yes | 6 |

### Zero-caller anchors

| Anchor | Occurrences in `src/` | Note |
|---|---|---|
| `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` | 1 (declaration only) | Resolved per the current implementation notes; not re-reported as open. |

## Source files cited (present)

- `src/farmbench/engine/soil-test.ts`
- `src/farmbench/engine/nutrient-recommendations.ts`
- `src/farmbench/engine/nutrient-timing.ts`
- `src/farmbench/engine/crop-nutrients.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/yield.ts`
- `src/farmbench/engine/harvest.ts`
- `src/farmbench/engine/effects.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/strip-trials.ts`
- `src/farmbench/engine/crop-zones.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/field-work-advisory.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry/observability-variable-rate.ts`
- `src/farmbench/tools/registry-work-order-lime.ts`
- `src/farmbench/engine/credit.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/insurance-engine.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/market-system.ts`

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md#Soil testing` | yes |
| `lat.md/nutrient-herd-detail.md#Recommendations` | yes |
| `lat.md/crops.md#Nutrients and fertilizer` | yes |
| `lat.md/validity-evidence.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Documentation vs. source

| Doc claim (`lat.md/precision-agronomy.md#Soil testing`) | Source reality | Class |
|---|---|---|
| "The `soil_test` tool validates but ignores caller-supplied `samplingConditions`" | Matches: caller copy parsed for validation and echoed in `ignoredArgs`; `soilTestSamplingConditions` derives from state (`field-work.ts:1166-1190`). | source-verified |
| "`settleSoilTestNitrateCredits` applies the credit to field soil nitrogen on the night path and stamps the record so it cannot be applied twice" | Matches for the stamp; the applied amount is a pool top-up toward the measured stock, not a separate credit ledger. | source-verified |
| "`get_corn_mrtn_n_rate_band` subtracts a completed, available test's credit from the MRTN min/max (`adjustmentsApplied: ['soil_test_nitrate']`)" | Matches for min/max; the point rate comes from the same `authoritativeCreditedNRecommendation`. | source-verified |
| "`createFertilizerWorkOrder` also reads the latest available test … and warns when a requested N rate falls below it, but does not override that rate" | Matches. | source-verified |
| "`fieldWorkToolEntries` reports `appliedNitrateCreditKgHa` on the test result" | Matches, but the value is always 0 at sampling because `soilTestResultAvailable` is false; the field is a dead branch (STN-07). | source-verified |

## Tool surface checks

| Check | Result | Class |
|---|---|---|
| `soil_test` registered | yes (`field-work.ts:1072`, order 18) | source-verified |
| `fertilise_field` registered | yes (`field-work.ts:598`, order 16) | source-verified |
| `get_soil_report` registered | yes (`observe.ts:976`, order 20) | source-verified |
| `get_corn_mrtn_n_rate_band` registered | yes (`observe.ts:761`, order 18) | source-verified |
| `get_fertilizer_applications` registered | yes (`observe.ts:721`, order 17) | source-verified |
| `SOIL_TEST_COST_CENTS_PER_COMPOSITE` = 1500 | yes (`soil-test.ts:17`) | source-verified |
| `SOIL_TEST_NITRATE_HALF_LIFE_DAYS` = 30 | yes (`soil-test.ts:29`) | source-verified |
| Single writer of `field.soilTests` | yes (`field-work.ts:1353`) | source-verified |

## Committed artifacts read (not executed)

- `tests/unit/engine/enh-nitrate-credit.test.ts` — asserts once-only
  settlement and bounded top-up; class `committed-artifact`.
- Prior audit reports under `prompt_results/agent-readiness-v6/` and
  `prompt_results/agent-extra-readiness/` — used only for finding-ID
  context; class `historical`.

## Summary

- Anchors checked: 11
- Missing anchors: 0
- Zero-caller anchors: 1 (`zoneStandPlanterParity`, resolved)
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes: 0
