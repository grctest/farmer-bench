# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Evidence stamp

| Field | Value |
|---|---|
| Seed (proposed, not run) | 1 |
| Ruleset | `realism_v1` |
| Opening scenario | `farm-year-1y` / `buildStartingState` default opening |
| Horizon | 365 days |
| Runtime probe | **not performed** (no operator authorization) |
| Live model provider | not used |
| `bun test` / full check chain | not run (per prompt) |

## Method

1. Read all non-test `lat.md/*.md` (design docs), root `README.md` and
   `CHANGELOG.md`; ignored `plans/` and `deferred/`.
2. Read current source and catalogs, starting from the tool registry and
   tracing handler → engine → scheduler/Night → observation → ledger/NAV.
3. Recorded every claim with an evidence class:
   - `source-verified` — current source/catalog read this pass.
   - `committed-artifact` — checked-in test/artifact only.
   - `runtime-probed` — not used.
   - `historical` — only for prior-report corrections.
4. Did not modify `src/`, tests, catalogs, config or `lat.md/`.

## Anchor validation (60 anchors, 0 missing)

The 42 prompt-cited anchors all resolve in the current tree (file present,
symbol present, identifier used beyond its declaration):

- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`
- `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`
- `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply`
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`
- `src/farmbench/engine/soil.ts#createSoil`, `#applyLime`, `#phQualityFactor`, `#nutrientSufficiency`, `#coverFractionForField`
- `src/farmbench/engine/agronomy.ts#createAgronomySystem`
- `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `#SOIL_CLASS_YIELD_MULT`, `#LIME_STALE_SEASONS`, `#limeStaleStatus`, `#limeStalenessYieldFactor`, `#soilGradingQualityFactor`
- `src/farmbench/engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE`, `#createSoilTestRecord`, `#soilTestResultAvailable`, `#soilTestTurnaroundDays`, `#addSoilTestBusinessDays`, `#assessSoilTestSamplingConditions`, `#interpolateSoilTestIdw`
- `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones`, `#limeRecommendationTonsPerAcre`, `#limeRecommendationsByZone`, `#applyVariableRatePrescription`, `#applyVariableRateToField`
- `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`
- `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`
- `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
- `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#noticeEnablingTool`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `#LIME_PH_CEILING`

Additional anchors cited by this audit (also present):

- `src/farmbench/tools/registry-work-order-lime.ts#LIME_SUFFICIENCY_PH_MIN`, `#LIME_VRA_TARGET_PH`, `#createLimeVraWorkOrders`
- `src/farmbench/engine/soil-grading.ts#LIME_AUDIT_HORIZON_DAYS`, `#LIME_STALE_DAYS_WITHIN_HORIZON`, `#LIME_STALE_DAYS`
- `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`, `#isZoneDEOp`
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyLimeToZones`
- `src/farmbench/tools/registry-work-orders.ts#reservedInventoryQuantity`, `#createOperationWorkOrder`
- `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits`, `#soilTestNitrateCredit`, `#soilTestCompositeCount`
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`
- `src/farmbench/tools/registry/field-work-advisory.ts#precisionGridPrescription`
- `src/farmbench/engine/scheduler/index.ts#applyCropWorkOrderCompletion`

## Tool-surface checks

| Check | Result | Note |
|---|---|---|
| Duplicate registrations | none | `soil_test`, `apply_lime`, `recommend_lime`, `variable_rate_apply`, `get_field_status`, `get_soil_report`, `get_soil_status`, `get_nutrient_status`, `get_zone_detail` each registered once |
| Phase gates | pass | `soil_test` `*` (blocked at Night by dispatcher); `apply_lime` and `variable_rate_apply` `M/A/E`; reads `*` |
| Provider visibility | pass | `providerVisibleTools = TOOL_REGISTRY + ALIAS_TOOL_ENTRIES`; none placeholder |
| Schema aliases | pass | `sampling_mode`/`samplingMode`, `field_id`/`fieldId`, `zone_id`/`zoneId`, four `apply_lime` rate aliases, `tonsPerAcre`, `spreaderId`, `incorporationPlanned` admitted |
| Required alternatives | pass | `REQUIRED_TOOL_ARGS.apply_lime` requires field + one rate alias; `recommend_lime` validates `targetPh` |
| Caller trust | partial | `recommend_lime` `targetPh`/`bufferPh` unbounded (`F-LP-06`); `apply_lime` rate capped at 10 t/ac; VRA exact lime ignores caller rate |
| Units / integer quantities | pass | lime `t` lots; `order_input` quantity integer tons; soil-test composite count safe integer |
| Duplicate IDs | pass (current) | work-order id sequence; soil-test id includes day + current list length; VRA prescription ids deterministic |
| Reservation | pass (booking) | non-terminal work orders reserved (`reservedInventoryQuantity`); completion does not debit (`F-LP-01`) |
| Night / year boundary | pass | `addSoilTestBusinessDays` crosses year; `limeStaleStatus` uses absolute-day ordinals |
| Rejected-order rollback | n/a | no ledger mutation at lime booking; rejection returns state unchanged |

## Source-derived arithmetic (impossibility / bound proofs)

- Opening soil pH 6.5 is inside `PH_OPTIMAL_BAND` 6–7, so `phQualityFactor(6.5) = 1` (`source-verified`).
- Acidification cap 0.5 pH/application (`0.0015 × lb N/ac`); a 6.5 → <6.0 drop
  needs >333 lb N/ac in one pass (`source-verified`).
- `LIME_STALE_DAYS_WITHIN_HORIZON = round(365 × 0.75) = 274`; default
  `staleAfterDays` is 274, so the 1,095-day three-season branch is unreachable
  without an explicit caller value, and no caller passes one (`source-verified`).

## What could not be verified

- Whether a fixed-seed 365-day run completes the lime loop without harness
  faults (no dispatcher probe).
- Runtime profitability for the persona (no run, no opening headroom).
- The scenario driver (`scripted_farm_year`) was not executed; the opening
  state above is read from `buildStartingState`, and runtime driver effects are
  unverified.

## Remediation verification (2026-12-31)

All commands run from `/workspace/farmer-bench` with `timeout 180`; only
targeted files were checked (no full suite, no directory-wide sweeps, no
builds, no golden regeneration).

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-lime-ph-farmer.test.ts` | 14 pass, 0 fail (50 expects) |
| `timeout 180 bun test tests/unit/engine/lime-advice-observation.test.ts tests/unit/w3-read-tools.test.ts` | 14 pass, 0 fail |
| `timeout 180 bun test tests/vra-schema.test.ts` | 9 pass, 0 fail |
| `timeout 180 bun test tests/unit/entity-readiness/equipment-lime-capable-spreader.test.ts` | 22 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/zone-commit-grid-delta.test.ts` | 5 pass, 0 fail |
| `timeout 180 bun test tests/unit/agent-readiness-v6-lime-ph-farmer.test.ts tests/unit/final-cross-observation.test.ts` | 21 pass, 0 fail |
| `timeout 180 bun test tests/unit/w4-workorders.test.ts -t "LIME-3"` | 1 pass, 0 fail (rewritten LIME-3) |
| `timeout 180 bun test tests/unit/w4-workorders.test.ts` | 9 pass, 4 fail — 4 pre-existing unrelated failures (plant quality stamp, harvest activation, work-window gate `LIGHTNING_WINDOW` vs `PRECONDITION_FAILED`, traffic override); untouched by this remediation |
| `timeout 180 bun test tests/harvest-context.test.ts` | 5 pass, 1 fail — pre-existing unrelated ledger-balance failure in the weed-charge test; untouched |
| `timeout 180 bunx biome check <all touched src + test files>` | exit 0 (warnings only, no errors) |
| `timeout 180 bun run lat-coverage` | exit 1 — repo-wide pre-existing unanchored/duplicate `@lat` diagnostics (976 source files, 29 unanchored, 14 unreferenced, 10 duplicate); the new test carries an `@lat` citation; no new diagnostics attributable to this remediation |

### Files changed

- `src/farmbench/engine/crop-zone-commit.ts` — zoned lime settlement
  (`settleZonedLime`), fieldId tagging of local postings.
- `src/farmbench/engine/crop-operations.ts` — fieldId tagging on
  `applyLimeWorkOrder` / `applyFertilizerWorkOrder` postings.
- `src/farmbench/engine/soil-variable-rate.ts` — `LIME_NEUTRAL_PH`,
  `limePhResponse`, `LIME_TARGET_PH_BAND`, `LIME_BUFFER_PH_BAND`, inverted
  `limeRecommendationTonsPerAcre`, `expectedPh` on zone recommendations.
- `src/farmbench/engine/soil.ts` — `applyLime` delegates to `limePhResponse`;
  re-exports the shared constants.
- `src/farmbench/tools/registry-work-order-lime.ts` — treated-share
  `expectedPhDelta`, no-test advisory warning.
- `src/farmbench/tools/registry/w3-read-tools.ts` — `recommend_lime` bounds,
  `precisionAdvised`, `enablingTool: soil_test`.
- `src/farmbench/tools/registry/observability.ts` — 2 dp pH, zone
  `organicMatterPct` and `limeStatus` in `get_field_status` / `get_zone_detail` / rollup.
- `src/farmbench/tools/registry/field-work.ts` — field-tagged soil-test posting.
- `src/farmbench/tools/registry/observe.ts` — `get_soil_report` `stalenessRule`
  (`within_horizon` | `three_season`); `limeAdvice.recommendation` type.
- `src/farmbench/engine/scheduler/index.ts` — field-tagged `postWorkOrderCosts`.
- `src/farmbench/engine/crop-plan.ts` — `untaggedCostsCents` + `scope` on
  `cropPlanLedgerVariance`.
- `src/farmbench/engine/crop-completion.ts` — field-tagged flower-cut labour posting.
- `src/farmbench/engine/observe-alerts.ts` — in-band zero rate / `recommendation`,
  `limeStalenessAlerts`.
- `src/farmbench/engine/observe-views.ts` — wire `limeStalenessAlerts` into `allAlerts`.
- `lat.md/crops.md`, `lat.md/tool-catalog.md`, `lat.md/precision-agronomy.md` — doc updates.
- `tests/unit/agent-readiness-v6-lime-ph-farmer.test.ts` — new regression suite (14 tests).
- `tests/unit/w4-workorders.test.ts`, `tests/unit/w3-read-tools.test.ts`,
  `tests/unit/engine/lime-advice-observation.test.ts` — updated obsolete expectations.
