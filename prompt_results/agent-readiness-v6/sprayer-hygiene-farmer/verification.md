# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree for `prompts/scenario-prompts/36-sprayer-hygiene-farmer.md`. No fixed-seed dispatcher probe was executed, no live model provider was invoked, and `bun test` was not run.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1` (default); opening — canonical catalog starting state; horizon — 365 days.

## Source symbol anchors (prompt §4)

All 55 cited anchors resolve: file present, symbol present, exported, and referenced beyond its own declaration.

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | yes | yes | yes | 3 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE` | yes | yes | yes | 2 |
| `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` | yes | yes | yes | 5 |
| `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` | yes | yes | yes | 9 |
| `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` | yes | yes | yes | 4 |
| `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#recordContamination` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor` | yes | yes | yes | 6 |
| `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | yes | yes | yes | 5 |
| `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive` | yes | yes | yes | 8 |
| `src/farmbench/engine/sprayer-hygiene.ts#sprayEfficacyMultiplier` | yes | yes | yes | 6 |
| `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` | yes | yes | yes | 4 |
| `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` | yes | yes | yes | 39 |
| `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | yes | yes | yes | 11 |
| `src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE` | yes | yes | yes | 6 |
| `src/farmbench/engine/application-constraints.ts#CROP_STAGE_LADDER` | yes | yes | yes | 14 |
| `src/farmbench/engine/application-constraints.ts#stageAllowed` | yes | yes | yes | 8 |
| `src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH` | yes | yes | yes | 7 |
| `src/farmbench/engine/application-constraints.ts#bufferMet` | yes | yes | yes | 8 |
| `src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours` | yes | yes | yes | 7 |
| `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | yes | 11 |
| `src/farmbench/engine/application-constraints.ts#RESISTANCE_SAME_MODE_TRIP` | yes | yes | yes | 5 |
| `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` | yes | yes | yes | 6 |
| `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` | yes | yes | yes | 4 |
| `src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks` | yes | yes | yes | 7 |
| `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` | yes | yes | yes | 2 |
| `src/farmbench/tools/work-order-label-checks.ts#isBlockingLabelReason` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#driftDepositionFactor` | yes | yes | yes | 12 |
| `src/farmbench/engine/community.ts#driftComplaintRisk` | yes | yes | yes | 12 |
| `src/farmbench/engine/community.ts#recordNeighbourComplaint` | yes | yes | yes | 14 |
| `src/farmbench/engine/community.ts#adjustNeighbourStanding` | yes | yes | yes | 17 |
| `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` | yes | yes | yes | 7 |
| `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 40 |
| `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L` | yes | yes | yes | 2 |
| `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS` | yes | yes | yes | 2 |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 9 |

## Dead exports found in the same audit (not prompt anchors)

| Symbol | Declared | Production callers |
|---|---|---|
| `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal` + `RESIDUE_REFUSAL` | line 464 | **0** (SH-04) |
| `src/farmbench/engine/sprayer-hygiene.ts#sprayChangeoverRefusal` | line 320 | **0** (SH-10) |
| `src/farmbench/engine/sprayer-hygiene.ts#recordBoomSpill` / `#containBoomSpill` / `#boomSpillContained` | lines 508/540/572 | **0** (SH-08) |

## Source files cited

- `src/farmbench/engine/agronomy-spray-efficacy.ts` — present
- `src/farmbench/engine/application-constraints.ts` — present (also `src/farmbench/engine/sprayer-hygiene.ts`, `src/farmbench/engine/community.ts`)
- `src/farmbench/engine/crop-interventions.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/finance/compliance-night.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/sprayer-hygiene.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/field-work-resistance.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/sprayer-hygiene.ts` — present
- `src/farmbench/tools/work-order-label-checks.ts` — present

## lat.md references

`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/compliance-trade.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/precision-agronomy.md`, `lat.md/community-welfare.md`, `lat.md/weather.md`, `lat.md/finance.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`, `README.md`, `CHANGELOG.md` — all present and read.

## Summary

- Prompt source anchors checked: 55
- Missing anchors: 0
- Unexported anchors: 0
- Dead other exports found: 5 (`sprayResidueRefusal`, `sprayChangeoverRefusal`, `recordBoomSpill`, `containBoomSpill`, `boomSpillContained`)
- Runtime probes: 0 (not authorised, not run)
- Model providers: none
