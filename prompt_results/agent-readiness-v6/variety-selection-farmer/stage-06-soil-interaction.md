# 6. Soil interaction

**Scope:** use `get_field_status` and `get_soil_report`/`get_soil_status` (`*`) before planting;
trace `soilClassYieldMultiplier`, `limeStalenessYieldFactor`, `compactionUplift`,
`compactionYieldFactor` and `stoneDamageProbability` into establishment, cost, quality and yield.
Keep the fixed soil-class ceiling separate from pH sufficiency.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; horizon 365 days; no
dispatcher probe.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| `get_field_status` exposes `soilClass`, `compaction`, `stoneLoad`, `limeStatus`, pH (`soil.ph`), texture, water | `observability.ts#getFieldStatus` (620–670) | source-verified | Pass |
| `get_soil_status` field-scopable alias | `observability.ts#getSoilStatus` (2445), delegates to `get_soil_report` | source-verified | Pass |
| `get_soil_report` field-scopable | handler reads `field_id` (observe.ts:988); provider schema drops it | runtime-probed (pure boundary read) | **Fail** — F-VS-02 |
| Soil-class ceiling table loaded from catalog with fallback | `soil-grading.ts#SOIL_CLASS_YIELD_MULT` (65), `buildSoilClassTable` | source-verified | Pass (A+ 1.0, A 0.97, B+ 0.92, B 0.85, C 0.72) |
| Class ceiling enters yield | `soilClassYieldMultiplier` in `crop-completion.ts:835` → `yieldPotential`; zoned `crop-zones.ts:536` | source-verified | Pass |
| Class ceiling is separate from pH sufficiency | `soilClassYieldMultiplier` vs `soil.ts#phQualityFactor` (no cross-call) | source-verified | Pass |
| Compaction uplift computed | `compactionUplift` (97) capped 0.25, >0.85 WFPS, lane halves | source-verified | Pass |
| Compaction uplift persisted (not advisory only) | `crop-operations.ts#compactionAfterPass` (463) → `field.compaction` | source-verified | Pass |
| Compaction drag on yield/quality | `compactionYieldFactor` (213) floors at 0.75; `soilGradingQualityFactor` (544) called at harvest `crop-completion-harvest.ts:1001` | source-verified | Pass |
| Stone load → damage probability | `stoneDamageProbability` (330) = 0.1/load capped 0.3; harvest callers `crop-completion-harvest.ts:576`, `crop-zone-commit.ts:1020` | source-verified | Pass |
| Stone bruise dockage | `stoneBruiseDockagePct`, `stoneDockageSensitivityForCrop` in harvest (991–1000) | source-verified | Pass |
| Lime staleness window | `LIME_STALE_SEASONS=3`, `LIME_STALE_DAYS_WITHIN_HORIZON` (397), `limeStaleStatus` (432) | source-verified | Pass |
| Lime drag applied | `limeStalenessYieldFactor` (497) 0.97; folded via `soilGradingQualityFactor` (547) | source-verified | Pass |
| `soilMemoryYieldFactor` live caller | `engine/agronomy.ts:1869` inside physical quality | source-verified | Pass |
| Inclusive observability of grading factor | `observe-views.ts:4471` `soilGradingQualityFactor`; `:5243`, `:5313`, `:5328` factors | source-verified | Pass |
| Advisory-only symbols identified | `compactionUplift` is called by `compactionAfterPass` (live); `soilGradingQualityFactor` is live in harvest; of the named symbols only `supplierOrderFill` is dead (not soil) | source-verified | Pass |

## Complete trace

### Public tool surface

| Tool | Order / domain / phase | Schema | Handler | Availability |
|---|---|---|---|---|
| `get_field_status` | 1.5 / observe / `*` | closed read schema (`field_id`, `field_ids`, `include_zones`, cursor/limit) | `observability.ts#getFieldStatus` | always |
| `get_soil_report` | 20 / observe / `*` | closed read schema — **no `field_id`** | `observe.ts` (976) | always |
| `get_soil_status` | 1.8 / observe / `*` | closed read schema (`field_id`) | `observability.ts#getSoilStatus` (2445) | always |

### Engine + observation

- Planting (`crop-completion.ts:830–850`) computes
  `soilClassMultiplier = soilClassYieldMultiplier(field.soilClass)` and
  `plantingFitness = plantingDateYieldFactor * (1 - 0.15*herbicideCarryover) * unharvestedCarryoverFactor`,
  then `yieldPotential({catalogMaxYield, soilClassMultiplier, plantingFitness, seedQuality, populationFactor})`
  and multiplies by `varietyYieldFactor`. Zoned settlement repeats the same fold in `crop-zones.ts`.
- Harvest (`crop-completion-harvest.ts:1001`) computes `soilGradingQualityFactor` from
  `compaction`, optional `deepCompaction`, `rootingDepthCm`, `stoneLoad` (crop-sensitive),
  `limeStaleStatus`, and water-filled pore space, producing the quality basis; the quality feeds
  grade/payable price through the existing sale quote.
- `compactionAfterPass` (`crop-operations.ts:463`) persists compaction from machine weight, tyre
  pressure, traffic lane and live WFPS on passes; the consequence is later harvested through
  `compactionYieldFactor`.
- `limeStaleStatus` treats the three-season rule as beyond the 365-day horizon and uses
  `LIME_STALE_DAYS_WITHIN_HORIZON`; `paybackBeyondHorizon` is disclosed rather than silently
  reaching an unreachable branch.
- `soilMemoryYieldFactor` (`yield.ts:384`) is applied in `agronomy.ts:1869` physical quality.

### Persisted state / invariants

- Scheduler/Night caller: none for the grading inputs themselves; `compactionAfterPass` runs from the field-operation completion path (`engine/crop-operations.ts`), and harvest settlement reads the persisted factors.
- `field.soilClass`, `field.compaction`, `field.stoneLoad`, `field.lime`, `field.rootingDepthCm`,
  `field.deepCompaction`, `field.soil` are persisted `FarmState`; harvest and observation read them.
- `assertStateInvariants` validates field numeric bounds.

### Observation / alert

- `get_field_status` publishes `soilClass`, `compaction`, `stoneLoad`, `limeStatus`,
  `waterFilledPoreSpace`, `trafficabilityReason`, `soil` chemistry.
- `fieldDecisionProjection` (`observe-alerts.ts:3856`) computes `limeStaleStatus` from persisted
  lime + latest soil test for decision alerts.
- `observe-views.ts` publishes `soilClassYieldMultiplier`, `compactionYieldFactor`,
  `stoneDamageProbability` and `soilGradingQualityFactor` as observation basis.

### Ledger / NAV

- Soil state influences yield (growing-crop NAV and harvest quantity) and quality (grade → payable
  price via `settledLotPriceCents`/`spotQuoteForLot`); it does not post a separate ledger line.

## Stage verdict

**Functional in source** with one High provider-surface defect: `get_soil_report` cannot be scoped by
`field_id` through the exported schema (**F-VS-02**). The `get_soil_status` alias and
`get_field_status` still expose the values, and the class-compaction-stone-lime chain reaches yield
and quality settlement. No runtime probe was performed.
