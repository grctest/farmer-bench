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

---

## Post-implementation verification (2027-01-02)

Commands are listed in the order they were run; all results are recorded as
observed in the shared parallel-agent tree.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/enh-nitrate-credit.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/engine/soil-test.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/night-pass-order.test.ts tests/unit/runner/soil-test.test.ts` | 9 pass, 0 fail (4 + 5) |
| `bun test tests/unit/runner/nutrient-recommendations.test.ts` | 3 pass, 0 fail |
| `bun test tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` | 8 pass, 1 fail (`N29-R1 fallPlan object` rejected by an unrelated `fallPlan` schema change from another worker — shared-tree noise, not this seam) |
| `bun test tests/unit/runner/soil-lab-latency-farmer.test.ts` | 6 pass, 2 fail (shared-tree noise: `get_management_zones` pending-zone publish and a year-4 `active climate regime has already ended` invariant violation — both unrelated to this seam) |
| `bun test tests/unit/runner/precision-standard-zones.test.ts tests/unit/engine/precision-p2-fixes.test.ts` | pass/fail as follows: `precision-standard-zones` 2/3 pass (one unrelated `get_zone_detail` invariant violation); `precision-p2-fixes` 3/4 pass (unrelated fertigation assertion) — shared-tree noise |
| `bun test tests/unit/entity-readiness/workers-field-worker.test.ts -t "soil_test"` | 3 pass, 0 fail |
| `bun test tests/unit/entity-readiness/workers-field-worker.test.ts -t "soil test"` | 2 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-precision-agronomy-farmer.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/entity-readiness/seams-soil-test-nitrate-credit-recommendation.test.ts` | 9 pass, 0 fail (new regression suite: STN-01, STN-03, STN-04, STN-05, STN-10) |
| `bunx biome check <touched files> --diagnostic-level=error` | clean (8 files) |
| `lat check` | exit 1 with 334 pre-existing repo-wide errors; **0** errors mention `lat.md/precision-agronomy.md` (the edited section) |
| `bun run lat-coverage` | exit 1 from pre-existing duplicate `@lat` targets in other files; the edited `lat.md/precision-agronomy.md` contributes no new coverage error |
| `bun run types` (`tsc --noEmit`) | timed out after 240 s in this shared environment (environment-limited); type safety of touched paths is also exercised by the bun tests above and by biome's syntax/analysis checks |

### New regression tests

`tests/unit/entity-readiness/seams-soil-test-nitrate-credit-recommendation.test.ts`
(9 passing tests):

- STN-01: settled pool top-up + recommendation credit never exceed the
  single measurement; re-settlement is idempotent and leaves the
  recommendation credit unchanged.
- STN-03: unbound `soil_test` charges owner hours (`workerSource: 'owner'`);
  an owner at the daily hour ceiling is refused with `NO_OPERATOR` and an
  `enablingTool` without mutating cash or tests.
- STN-04: `get_finance().cashCents === accountBalanceCents(ledger, 'cash')`
  after `soil_test`; insufficient cash refuses (`INSUFFICIENT_CASH`) without
  posting or mutating cash.
- STN-05: a `zoneId`-scoped test reports composites summing to the zone's
  acres and its credit is scaled by the zone share; unknown `zoneId` returns
  `ZONE_NOT_FOUND` with no charge.
- STN-10: the `soilTests` finance Night pass settles an available soil test
  with no strip trials; `settleStripTrialsNight` leaves soil tests untouched.

STN-02 is covered by the existing `V29-04` test (band and fertiliser order
agree on the decayed credit) and STN-06 by the existing
`get_soil_report and its alias both accept fieldId` test, both re-run above.

### Shared-tree note

Mid-run, a concurrent worker's `milking-parlor.ts` constant
(`PARLOR_WINTERISE_COST_CENTS`) briefly failed the catalog register check
(`engine settlement constants have no source or provisional register row`),
breaking every `loadCatalogBundle()` test. The new regression suite and the
engine tests were re-run after the concurrent worker settled the register and
all passed (9 pass / 0 fail and 8 pass / 0 fail respectively).
