# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run. No `bun test`, full check chain or live model
provider was executed.

Audit conditions: ruleset `realism_v1`, opening scenario
`buildStartingState` (standard opening), horizon 365 days, seed not applicable
(no run).

## Source symbol anchors

Occurrences counted across `src/` (word-boundary matches).

| Anchor | File present | Exported | Occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | 5 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | 13 |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | 5 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | 7 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | 8 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | 40 |
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | yes | yes | 5 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | 3 |
| `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes | 6 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 43 |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | 6 |
| `src/farmbench/engine/soil.ts#advanceWeedSeedbank` | yes | yes | 11 |
| `src/farmbench/engine/soil.ts#decayHerbicideCarryover` | yes | yes | 9 |
| `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | yes | yes | 3 |
| `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode` | yes | yes | 3 |
| `src/farmbench/engine/agronomy.ts#fieldMoaResistance` | yes | yes | 14 |
| `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | 11 |
| `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | yes | yes | 33 |
| `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | yes | yes | 14 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | 11 |
| `src/farmbench/engine/application-constraints.ts#weedToolDecision` | yes | yes | 7 |
| `src/farmbench/engine/agronomy.ts#weedCompletionCharges` | yes | yes | 2 |
| `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` | yes | yes | 7 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | 517 |
| `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement` | yes | yes | 3 |
| `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids` | yes | yes | 8 |
| `src/farmbench/engine/field-history.ts#rotationAcceptance` | yes | yes | 13 |
| `src/farmbench/engine/field-history.ts#plantingRotationQuality` | yes | yes | 5 |
| `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` | yes | yes | 2 |
| `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` | yes | yes | 6 |
| `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | yes | yes | 11 |
| `src/farmbench/engine/application-constraints.ts#reiOverrideConsequence` | yes | yes | 6 |
| `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` | yes | yes | 6 |
| `src/farmbench/engine/harvest.ts#harvestGrade` | yes | yes | 20 |
| `src/farmbench/engine/markets.ts#sellSpotLot` | yes | yes | 35 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 32 |
| `src/farmbench/engine/agronomy.ts#weedChargeOrderTag` | yes | yes | 3 |
| `src/farmbench/engine/agronomy.ts#ledgerRecordsWeedOrder` | yes | yes | 2 |
| `src/farmbench/engine/soil.ts#projectWeedSeedbank` | yes | yes | 10 |
| `src/farmbench/engine/pests.ts#pestTreatmentChargeCents` | yes | yes | 6 |

## Source files cited

All 26 files exist and were read:
`src/farmbench/engine/agronomy.ts`, `application-constraints.ts`,
`crop-operations.ts`, `crop-quality.ts`, `field-history.ts`, `harvest.ts`,
`ledger.ts`, `markets.ts`, `observe.ts`, `pests.ts`, `scoring.ts`, `soil.ts`,
`state/invariants.ts`, `tillage-policy.ts`;
`src/farmbench/runner/dispatcher.ts`, `tool-validation.ts`;
`src/farmbench/tools/input-schema-fallbacks.ts`, `registry-types.ts`,
`registry-work-order-activation.ts`, `registry-work-orders.ts`, `registry.ts`,
`work-order-label-checks.ts`;
`src/farmbench/tools/registry/field-work-resistance.ts`, `field-work.ts`,
`info-economy.ts`, `observability.ts`.

## lat.md references

All 10 required references resolve:
`lat.md/tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `crops.md`,
`compliance-trade.md`, `precision-agronomy.md`, `land-water.md`,
`crop-operations.md`, `lat.md`, `provenance-integrity.md`.

## Tool-surface parity checks (source-verified)

| Check | Result |
|---|---|
| `get_field_status` fallback arg keys include `fieldId`/`fieldIds`/`field_id`/`field_ids`/`include_zones` | yes |
| `scout_field` fallback arg keys include `fieldId`/`field_id`/`zoneId`/`zone_id` | yes |
| `scout_field_visit` fallback arg keys include `focus` | yes |
| `get_scouting_history` fallback arg keys include `fieldId`/`field_id` | yes |
| `start_work_order` fallback arg keys include `operation`, `tool`, and the machine/operator aliases | yes |
| `spray_field` fallback arg keys include `product_id`, `rate_l_ac`, `strict`, `strictLabelMode` | yes |
| `set_tillage_system` fallback arg keys include `tillageSystem` and `system` | yes |
| `plant_field` fallback arg keys include `cropId`/`crop_id`, `seed_units` | yes |
| `WORK_ORDER_OPERATIONS` includes `weed` and `till` | yes |
| Duplicate tool-name guard | `TOOL_BY_NAME` throws on duplicate at module load |

## Summary

- Anchors checked: 44
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 0
- Commands not run: `bun test`, full check chain, live model provider
