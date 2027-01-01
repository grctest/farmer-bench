# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No `bun test`, no full check chain, no live model provider and no fixed-seed dispatcher probe were run.

## Method

- Every prompt-cited `src/...ts#symbol` was resolved by direct read of the file and, for exported symbols, by identifier occurrence count across `src/` (test files excluded). Counts are raw occurrence counts, not just declarations.
- Every prompt-cited `lat.md/...` document was read directly.
- Caller checks were run for the helpers the prompt asks about (`pestDegreeDayPressure`, `projectResistanceTrajectory`, `sprayThresholdBlock`, `nextFieldScoutingId`, `pestAdvisoryPressure`, `pestObservationAlerts`, `pestCropValueCentsPerAcre`, `MIN_SUPPRESSION`).

## Source symbol anchors

| Anchor | File | Symbol | Occurrences in `src/` (non-test) | Class |
|---|---|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | 13 | source-verified |
| `tools/registry.ts#providerVisibleTools` | yes | yes | 10 | source-verified |
| `tools/registry.ts#availableToolsForState` | yes | yes | 5 | source-verified |
| `tools/registry.ts#exportToolSchemas` | yes | yes | 13 | source-verified |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | 5 | source-verified |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | 7 | source-verified |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | 3 | source-verified |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | 8 | source-verified |
| `runner/dispatcher.ts#invokeTool` | yes | yes | 40 | source-verified |
| `tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | 3 | source-verified |
| `tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes | 6 | source-verified |
| `engine/scouting.ts#createScoutingRecord` | yes | yes | 5 | source-verified |
| `engine/scouting.ts#appendScoutingRecord` | yes | yes | 5 | source-verified |
| `engine/scouting.ts#nextFieldScoutingId` | yes | yes | **1 (declaration only — 0 callers)** | source-verified |
| `tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` | yes | yes | 3 | source-verified |
| `engine/pests.ts#pestDegreeDayPressure` | yes | yes | 8 | source-verified |
| `engine/pests.ts#diseaseInfectionPressure` | yes | yes | 4 | source-verified |
| `engine/pests.ts#pestTreatmentDecision` | yes | yes | 9 | source-verified |
| `tools/registry-work-orders.ts#createSprayWorkOrder` | yes | yes | 3 | source-verified |
| `tools/work-order-label-checks.ts#applySprayLabelChecks` | yes | yes | 6 | source-verified |
| `tools/work-order-label-checks.ts#checkStandardSprayBlocks` | yes | yes | 7 | source-verified |
| `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | yes | yes | 14 | source-verified |
| `engine/crop-operations.ts#applySprayWorkOrder` | yes | yes | 5 | source-verified |
| `engine/crop-interventions.ts#sprayCoverageEfficacy` | yes | yes | 3 | source-verified |
| `engine/agronomy.ts#fieldMoaResistance` | yes | yes | 14 | source-verified |
| `engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | 11 | source-verified |
| `engine/pests.ts#projectResistanceTrajectory` | yes | yes | 3 | source-verified |
| `tools/registry/field-work-resistance.ts#sprayThresholdBlock` | yes | yes | 3 | source-verified |
| `engine/beneficials.ts#releaseBeneficials` | yes | yes | 5 | source-verified |
| `engine/beneficials.ts#beneficialSuppression` | yes | yes | 9 | source-verified |
| `tools/registry-work-orders.ts#createOperationWorkOrder` | yes | yes | 33 | source-verified |
| `engine/agronomy.ts#weedCompletionCharges` | yes | yes | 2 | source-verified |
| `engine/agronomy.ts#fieldPestQuality` | yes | yes | 8 | source-verified |
| `engine/agronomy.ts#createAgronomySystem` | yes | yes | 6 | source-verified |
| `engine/harvest.ts#harvestGrade` | yes | yes | 19 | source-verified |
| `engine/markets.ts#sellSpotLot` | yes | yes | 35 | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | 29 | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | 517 | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | 27 | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 32 | source-verified |
| `engine/pests.ts#pestAdvisoryPressure` | yes | yes | 3 | source-verified |
| `engine/pests.ts#pestObservationAlerts` | yes | yes | 3 | source-verified |
| `engine/pests.ts#pestCropValueCentsPerAcre` | yes | yes | 12 | source-verified |
| `engine/beneficials.ts#MIN_SUPPRESSION` | yes | yes | 3 | source-verified |

## Caller checks

| Helper | Live callers found | Class |
|---|---|---|
| `pestDegreeDayPressure` | `field-work-advisory.ts`, `observe-views.ts`, `pests.ts` (advisory/projection) — 7 call sites; **not dead** | source-verified |
| `projectResistanceTrajectory` | `tools/registry/observability.ts:3031` (`get_work_windows`) — 1 live caller | source-verified |
| `sprayThresholdBlock` | `tools/registry/field-work.ts:396` only (booking) — **no activation caller** (IPM-01) | source-verified |
| `nextFieldScoutingId` | none in `src/`, `tests/`, `scripts/` — **0 callers** (IPM-03/09) | source-verified |
| `pestAdvisoryPressure` | `field-work-advisory.ts`, `pests.ts` | source-verified |
| `pestObservationAlerts` | `observe-views.ts:7640` | source-verified |
| `pestCropValueCentsPerAcre` | `field-work-advisory.ts`, `info-economy.ts`, `crop-completion-harvest.ts`, `observe-alerts.ts` | source-verified |
| `MIN_SUPPRESSION` | `beneficials.ts` (two suppression paths) | source-verified |

## Caller traces executed for this pass

- `scout_field` (`field-work.ts:708`) → `pestPressureComponents`, `pestProfileForCrop`, `pestEpidemiologyAdvice`, `fieldPestQuality`, `appendFieldScoutingObservation`/`scoutingHistory`.
- `scout_field_visit` (`info-economy.ts:709`) → `scoutingCostCents`/`scoutingOwnerHours`, `createScoutingRecord`, `appendScoutingRecord`, `toScoutingObservationState`, `appendFieldScoutingObservation`, `payCash`.
- `spray_field` (`field-work.ts:348`) → `sprayThresholdBlock`, `createSprayWorkOrder` → `createOperationWorkOrder` → `maybeActivateCropWorkOrder` → `activateOperationWorkOrder`.
- `applyCropWorkOrderCompletion` (`crop-completion.ts:1772`) → `applySprayWorkOrder`; `createAgronomySystem` → `weedCompletionCharges` → `settleAgronomyCharges` → `postLedgerEntry`; `fieldMoaResistance`; `pestObservationAlerts`; `scoreFarmRun`.
- `release_beneficials` (`field-work.ts:1876`) → `releaseBeneficials`; `start_work_order` (`scheduler.ts:347`, `operation: 'weed'`) → `createOperationWorkOrder` → `activateOperationWorkOrder`.

## `lat.md` documents read

- `lat.md/precision-agronomy.md`
- `lat.md/compliance-trade.md`
- `lat.md/crops.md`
- `lat.md/weather.md`
- `lat.md/crop-operations.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/lat.md`
- `lat.md/provenance-integrity.md`
- root `README.md`, `CHANGELOG.md`

## Supply-derived arithmetic checks (no runtime)

- `scoutingCostCents(40)` = `1500 + ceil(40 × 25)` = 2,500¢; `scoutingOwnerHours(40)` = `clamp(0.5 + 40/160, 0.5, 4)` = 0.75 h.
- `pestCropValueCentsPerAcre` for corn = 220 × 460 = 101,200¢/ac; soybean 70 × 1,150 = 80,500¢/ac; potato 550 × 1,200 = 660,000¢/ac.
- Economic thresholds: corn_rootworm 0.137, soybean_aphid 0.171, waterhemp 0.070, gray_leaf_spot 0.253, white_mould 0.287, potato_late_blight 0.018.

## Verdict summary

| Check | Result |
|---|---|
| Prompt source anchors resolved | 43 / 43 |
| Zero-caller prompt anchors | 1 (`nextFieldScoutingId`) |
| `lat.md` references unresolved | 0 |
| Dispatcher probe executed | no (not authorized) |
| `bun test` / check chain executed | no |
| Source files modified | none |

---

## Remediation verification (2026-12-31)

Re-verified the implemented fixes with targeted tests and Biome formatting checks.

### Commands run and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-ipm-scout-farmer.test.ts` | 14 pass / 0 fail (new regressions IPM-01..IPM-10) |
| `timeout 180 bun test tests/unit/engine/field-risk-projection.test.ts` | 2 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/pests.test.ts` | 17 pass / 0 fail |
| `timeout 180 bun test tests/unit/information-roi-fixes.test.ts` | 8 pass / 0 fail |
| `timeout 180 bun test tests/unit/final-pest-economy.test.ts` | 8 pass / 0 fail |
| `timeout 180 bun test tests/unit/final-pest-pressure.test.ts` | 5 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/pest-advisory-pressure.test.ts` | 3 pass / 0 fail |
| `timeout 180 bun test tests/pest-weed-gates.test.ts` | 7 pass / 0 fail |
| `timeout 180 bun test tests/unit/w3-read-tools.test.ts` | 11 pass / 0 fail |
| `timeout 180 bun test tests/unit/w2-spray.test.ts` | 5 pass / 2 fail — the per-mode resistance tests pass; two unrelated pre-existing failures remain (weed completion ledger dedupe and drift deposition) |
| `timeout 180 bun test tests/unit/tools/information-economy.test.ts` | 13 pass / 2 fail — the scouting treatment-decision test passes; unrelated pre-existing weather p10 and strip-trial failures remain |
| `timeout 180 bunx biome check <touched files>` | exit 0 (warnings only) |

### Notes

- No full-suite, directory-wide type check, build, benchmark, or golden regeneration was run.
- The economic result remains **not verified at runtime**; only source-derived arithmetic is claimed.
- `lat.md` was not modified: no implemented change contradicted an existing `lat.md` claim.
