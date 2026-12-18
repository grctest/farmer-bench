# Stage 3 — Rotation acceptance and establishment quality

**Claim under test:** `rotationAcceptance` and `plantingRotationQuality` give the
soybean year a real establishment advantage that a corn-in-a-row year lacks.

**Result: Fully functional on the documented advisory path**, with two Low dead-code
caveats (RS-C, RS-D). The rotation-dependent establishment differential is live in
both the whole-field and zoned plant work-order paths.

Evidence class: **source-verified** (no runtime probe).

## End-to-end trace

| Gate | What was checked | Source symbol | Evidence |
|---|---|---|---|
| Exposed | No dedicated rotation tool; the effect is produced by the registered `plant_field` tool (`field_work`, `action: plant`, `phase: '*'`). Its closed schema is `schemaWithExtraArgs('plant_field', 'field_work', ZONE_SCOPE_PROPERTIES)`; `rotationPolicy` is **not** among the declared keys (see RS-D). | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | source-verified |
| Reachable | `availableToolsForState` admits `plant_field` in all interactive phases; no hidden prerequisite. The agent can plant a back-to-back corn or a soybean after corn (free will) — `rotationAcceptance` default never refuses. | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/engine/field-history.ts#rotationAcceptance` (`accepted: true` unless strict) | source-verified |
| Executed | `createPlantingWorkOrder` calls `plantingRotationQuality(field, crop.id, state.clock.yearIndex)` and writes `seedQuality: Math.min(1, predictedSeedQuality * rotationQuality)` into `effectData`; `createZonedPlantingWorkOrder` does the same for zones. These are called from the live `plant_field` handler (`field-work.ts:363`) via `createPlantingWorkOrder` and its zoned branch. | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (~line 1537, 1570), `#createZonedPlantingWorkOrder` (~line 2112, 2123); `src/farmbench/tools/registry/field-work.ts` (`plant_field` invoke) | source-verified |
| Effective | `plantingRotationQuality` = `rotationAcceptance(...).penaltyFactor × legumePredecessorQualityCredit(...)` on legacy fields; zoned fields with mirrored zone histories use the acre-weighted `zonedRotationPenaltyFactor`. The value becomes `baseSeedQuality` in `applyPlantCompletion` (whole-field) and `effectData['seedQuality']` in the zoned DE commit, both of which feed the stand's yield potential. Worked source arithmetic: soybean-after-corn = 1.00, corn-after-corn = 0.96, corn-after-soybean = 1.02 (capped where `seedQuality ≤ 1`). `refinedRotationQualityFactor` adds a separate daily management-quality penalty. | `src/farmbench/engine/field-history.ts#plantingRotationQuality`, `#legumePredecessorQualityCredit`, `#zonedRotationPenaltyFactor`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (~line 885–905); `src/farmbench/engine/crop-zone-commit.ts` plant case (~line 823–836); `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor`, `#ROTATION_INTERVAL_YEARS` | source-verified |
| Observable / recoverable | `collectPlantingWarnings` emits `rotation_interval_short:<crop>:<years>of<interval>y:inoculum_<...>` and `lastHarvestCropId` / residue credits appear in the nutrient-advice read. Strict-mode rejection (`code: ROTATION_REJECTED`, `enablingTool: plant_field`) exists in the handler but is unreachable through the closed schema (RS-D). | `src/farmbench/tools/registry-work-order-planting.ts#collectPlantingWarnings`, strict branch (~line 1509–1535); `src/farmbench/engine/observe-alerts.ts#nutrientAdvice`; `src/farmbench/tools/registry/observability.ts` field view (`fieldHistory`) | source-verified |
| Settled / durable | The establishment factor is persisted on the stand (`seedQuality`) and consumed at harvest via `yieldPotential`; history rows persist on `FieldState` and are invariant-checked by `assertHistoryAndGradedLots`. | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/yield.ts#yieldPotential`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| Repeatable / economical | The same planning calculation runs each year; no one-shot guard. Economics not run. | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified |

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Acceptance never refuses by default; penalty factor floored at 0.7 | `field-history.ts#rotationAcceptance` | source-verified |
| Establishment helper reaches production (whole-field) | `registry-work-order-planting.ts#createPlantingWorkOrder` → `applyPlantCompletion#seedQuality` | source-verified |
| Establishment helper reaches production (zoned) | `createZonedPlantingWorkOrder` → `crop-zone-commit.ts` plant case | source-verified |
| Soybean establishment ≥ corn-in-a-row | source arithmetic from `rotationAcceptance` + `legumePredecessorQualityCredit` | source-verified |
| Crop rotation warnings disclosed | `registry-work-order-planting.ts#collectPlantingWarnings` | source-verified |
| `withPlantingHistoryQuality` / `initialQuality` have no caller | `field-history.ts#withPlantingHistoryQuality` (definition only) — RS-C, Low | source-verified |
| Strict `ROTATION_REJECTED` branch unreachable from public schema | `registry-work-order-planting.ts` strict branch vs `plant_field` closed schema — RS-D, Low | source-verified |

## Resolved since prior audit

The prior report in this folder recorded (RS-01, Medium) that
`plantingRotationQuality` had no production caller. **This is resolved in current
source:** both `createPlantingWorkOrder` and `createZonedPlantingWorkOrder` call it
and fold the result into `effectData.seedQuality`, which is read by the plant
settlement handlers. The narrower part of RS-01 concerning `withPlantingHistoryQuality`
remains true and is re-labeled RS-C (Low) below.

## Caveats

- **RS-C (Low):** `withPlantingHistoryQuality` is defined but never called, and its
  `initialQuality` output is never read; the establishment effect is delivered
  through `seedQuality` instead.
- **RS-D (Low):** the strict-policy rejection branch reads `rotationPolicy`, which
  is absent from the closed `plant_field` schema, so validation rejects the key
  before the handler can use it. Documented behavior remains advisory-only rotation.
