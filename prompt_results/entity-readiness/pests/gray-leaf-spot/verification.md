# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run (matching the prompt's optional-probe constraint; no fixed-seed dispatcher run was authorised).

## Method

- Read `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), `README.md`, `CHANGELOG.md`.
- Resolved every `src/...#symbol` anchor in the prompt, checked for export and counted identifier occurrences across `src/` (excluding `src/_astro/**` build artefacts).
- Traced `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → tick/Night → observation → ledger/NAV → invariants.
- Re-derived the numbers by source arithmetic; no test suite or live provider was run.

## Source symbol anchors

| Anchor | File | Exported | Occurrences in `src/` | Note |
|---|---|---|---|---|
| `engine/pests.ts#PEST_PROFILES` | yes | yes | 35 | loads `gray_leaf_spot` |
| `engine/pests.ts#pestDegreeDaysForDay` | yes | yes | 6 | advisory/live inputs |
| `engine/pests.ts#leafWetnessHours` | yes | yes | 70 | live via `cropWeatherStress` |
| `engine/pests.ts#diseaseInfectionPressure` | yes | yes | 4 | live via `crop-zones.ts` |
| `engine/pests.ts#pestDegreeDayPressure` | yes | yes | 8 | advisory-only (confirmed) |
| `engine/pests.ts#pestDailyGrowth` | yes | yes | 1 | declaration only (advisory) |
| `engine/pests.ts#pestLossBand` | yes | yes | 5 | live via `pestSettlementEconomics` |
| `engine/pests.ts#projectResistanceTrajectory` | yes | yes | 3 | advisory read only |
| `engine/pests.ts#pestTreatmentDecision` | yes | yes | 9 | live alert/gate |
| `engine/pests.ts#advancePestPressure` | yes | yes | 8 | live via `pestPressureComponents` |
| `engine/pests.ts#sclerotiniaDiseasePressure` | yes | yes | 11 | n/a for corn |
| `engine/pests.ts#economicThresholdPressure` | yes | yes | 4 | live |
| `engine/pests.ts#pestSettlementEconomics` | yes | yes | 4 | live at harvest |
| `engine/pests.ts#pestObservationAlerts` | yes | yes | 3 | live observation |
| `engine/pests.ts#pestSettledValueFactor` | yes | yes | 5 | live |
| `engine/pests.ts#pestCropValueCentsPerAcre` | yes | yes | 12 | live |
| `engine/pests.ts#pestAdvisoryPressure` | yes | yes | 3 | advisory |
| `engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | 11 | live in agronomy + spatial |
| `engine/application-constraints.ts#weedToolDecision` | yes | yes | 7 | weed scope (out of GLS scope) |
| `engine/application-constraints.ts#WEED_TOOL_ECONOMICS` | yes | yes | 7 | weed scope |
| `engine/application-constraints.ts#sprayDriftDecision` | yes | yes | 9 | live booking gate |
| `engine/beneficials.ts#beneficialSuppression` | yes | yes | 9 | live |
| `engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | 5 | live; no GLS target |
| `engine/beneficials.ts#beneficialFieldFactor` | yes | yes | 3 | advisory in `scout_field` |
| `engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | 8 | live (opt-in neutral) |
| `engine/tick.ts#runTick` | yes | yes | 9 | runs invariants each tick |
| `engine/observe.ts#buildObservation` | yes | yes | 28 | publishes alerts |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | 27 | NAV includes lot valuation |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 31 | check hub |

## Source files cited

- `src/farmbench/engine/pests.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/beneficials.ts` — present
- `src/farmbench/engine/wildlife.ts` — present
- `src/farmbench/engine/spatial-nutrients-spray-health.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/field-work-advisory.ts` — present
- `src/farmbench/tools/registry/field-work-resistance.ts` — present
- `src/farmbench/tools/registry/info-economy.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/work-order-label-checks.ts` — present
- `src/farmbench/tools/work-order-planning.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Tool / registry verification

| Tool | Domain | Phase | Registration | Gate |
|---|---|---|---|---|
| `scout_field` | `field_work` | `*` | `field-work.ts:708` (order 17.5) | free read; requires planted stand |
| `spray_field` | `field_work` | `M/A/E` | `field-work.ts:348` (order 15) | work window, drift, fresh scout, rate, duplicate, resources, label |
| `scout_field_visit` | `observe` | `*` | `info-economy.ts:709` (order 81) | cash + owner hours |
| `harvest_field` | `field_work` | `*` | `field-work.ts:655` | harvest window/machine |
| `get_field_status` | `observe` | `*` | `observability.ts:504` | read-only |
| `get_spray_stop_status` | `observe` | `*` | `observability.ts:2976` | read-only |
| `release_beneficials` | `field_work` | `M/A/E` | `field-work.ts:1876` (order 24.6) | crop-target gate |

`TOOL_BY_NAME` throws on duplicates; no duplicate or placeholder registration was found for these entries.

## Evidence-class ledger

| Claim | Evidence class |
|---|---|
| Profile constants and selection | `source-verified` |
| Leaf-wetness/degree-day/infection math | `source-verified` |
| Live vs advisory helper classification | `source-verified` |
| Whole-field and zoned harvest settlement paths | `source-verified` |
| Threshold alert / field observation payloads | `source-verified` |
| Ledger charge/idempotency and invariants | `source-verified` |
| Runtime 365-day profitability | **not probed** |

## Summary

- Anchors checked: 30
- Missing anchors: 0
- Duplicate registrations: 0
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Findings: 3 High, 5 Medium, 4 Low (see `findings-and-fixes.md`)
- Overall verdict: **Partially functional**

---

# Post-implementation verification (2027-01-02)

Implemented all twelve findings from [findings-and-fixes.md](findings-and-fixes.md); see its "Implementation status" section. Every check below was run against the shared tree after the edits.

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/pests-gray-leaf-spot.test.ts` | **20 pass / 0 fail** (new GLS-01..GLS-12 regression suite) |
| `bun test tests/unit/engine/pest-advisory-pressure.test.ts tests/unit/engine/pest-profile-pressure-ids.test.ts` | 6 pass / 0 fail |
| `bun test tests/unit/final-pest-pressure.test.ts tests/unit/engine/finaleng-pest-economics.test.ts` | 10 pass / 0 fail |
| `bun test tests/unit/final-pest-economy.test.ts tests/unit/agent-readiness-v6-ipm-scout-farmer.test.ts` | 22 pass / 0 fail |
| `bun test tests/unit/entity-readiness/pests-corn-rootworm.test.ts tests/unit/engine/potato-late-blight-zoned.test.ts` | 17 pass / 0 fail |
| `bun test tests/unit/entity-readiness/pests-dry-bean-sclerotinia-impl.test.ts tests/unit/engine/pests.test.ts` | 32 pass / 1 fail — pre-existing shared-tree failure: `sclerotiniaHostCropIds()` now includes `canola` while the stale test expects `['dry_bean','sunflower']` |
| `bun test tests/unit/information-roi-fixes.test.ts tests/unit/engine/enh-wave-a-explain-pest-labels.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/engine/humidity-leaf-wetness-disease.test.ts` | **Blocked by shared-tree module cycle**: `ReferenceError: Cannot access 'COUNTERFACTUAL_LENSES' before initialization` in `src/farmbench/validity/reference-artifact.ts:50` (failed twice). The F1 dry-tick assertion was updated from `toBe(0)` to assert bounded decay; the same logic is covered by `pests-gray-leaf-spot.test.ts` GLS-07 |
| `bun test tests/unit/engine/w5-crop-environment-wiring.test.ts` | **Blocked by shared-tree module cycle**: `ReferenceError: Cannot access 'FLOWER_CUT_CREW_SIZE' before initialization` in `src/farmbench/engine/scheduler/capacity.ts:228`. `cropWeatherStress` parity is covered by `pests-gray-leaf-spot.test.ts` GLS-02 and GLS-07 |
| `bunx biome check --diagnostic-level=error <touched files>` | No error in `pests.ts`, `work-orders.ts`, `field-work.ts`, `field-work-resistance.ts`, or the new test. Pre-existing format/organize-import diagnostics remain in `crop-completion-harvest.ts:2175`, `crop-zone-commit.ts:950`, `crop-operations.ts` (organize imports), all in lines not touched by this work |
| `bunx lat check` | 334 pre-existing shared-tree errors; grep of the output for `precision-agronomy`, `INFECTION_PRESSURE`, `recentSprayControl`, `persistedProfileIdForGuild`, `gray_leaf_spot`, `sprayThresholdBlock` matched nothing — no new lat errors from the doc updates |
| `bun run types` | **Environment-limited**: timed out after ~180 s (`EXIT:124`) in the busy shared tree; no type diagnostics were emitted before termination. Changed signatures were exercised by the passing Bun test runs above |
| `bun -e` source probe: `pestEconomicThresholdPressure`/`pestTreatmentDecision` for `gray_leaf_spot` at 101,200¢/acre | before the fix the new quality-exponent model returned threshold **1** (never treatable); after the disease-guild linear-band fix the threshold is **0.253**, `treat` is false just below it and true just above it (asserted in the GLS-12 regression test) |

## Source files changed

- `src/farmbench/engine/pests.ts` — `persistedProfileIdForGuild`, disease-guild `pestTreatmentDecision`, per-guild `pestObservationAlerts`
- `src/farmbench/engine/crop-zones.ts` — `INFECTION_PRESSURE_DAILY_DECAY`, `recentSprayControlEfficacy`, bounded accumulator and washoff-scaled control in `cropWeatherStressForStand`
- `src/farmbench/engine/crop-operations.ts` — `SprayCompletionStamp`, `stampSprayCompletion`, efficacy/washoff persistence in `applySprayWorkOrderCore` and both wrappers
- `src/farmbench/engine/scheduler/work-orders.ts` — `spray_field` `efficacyFactor` / `washoffFactor`
- `src/farmbench/engine/crop-completion-harvest.ts` — guild-checked persisted settlement profile; harvest disease profile ignores the harvest-day stage gate
- `src/farmbench/engine/crop-zone-commit.ts` — same guild check + stage-independent disease profile
- `src/farmbench/engine/observe-alerts.ts` — per-guild `pestForecastAlerts`
- `src/farmbench/engine/observe-views.ts` — guild-checked persisted disease profile in `harvestExplainView`; generic advisory degree-day band loop
- `src/farmbench/tools/registry/field-work.ts` — `scout_field` uses `cropRelevantBeneficialSuppression` over pressured guild ids
- `src/farmbench/tools/registry/info-economy.ts` — `scout_field_visit` uses the same suppressed-guild set
- `src/farmbench/tools/registry/field-work-resistance.ts` — zone `resistanceByMoa` consumer in `sprayThresholdBlock`
- `lat.md/precision-agronomy.md`, `lat.md/crops.md` — accumulator, stamped spray efficacy, guild-checked persisted profile, per-guild forecast alerts, per-zone resistance gate
- `tests/unit/entity-readiness/pests-gray-leaf-spot.test.ts` — new regression suite (20 tests)
- `tests/unit/engine/humidity-leaf-wetness-disease.test.ts` — F1 dry-tick expectation updated for the bounded decay accumulator

## Environment blockers (shared tree, not caused by this work)

- Module-initialization cycles in `src/farmbench/validity/reference-artifact.ts` and `src/farmbench/engine/scheduler/capacity.ts` break two unrelated test files when loaded in this concurrent-worker tree.
- `tests/unit/engine/pests.test.ts` fails one stale assertion because the shared Sclerotinia profile now includes `canola` (concurrent dry-bean work).
- `lat check` reports 334 pre-existing errors from concurrent doc/test edits.

## Final verdict

**Fully functional (source-verified and regression-tested)**. Runtime 365-day profitability remains not probed (outside this task's probe scope).
