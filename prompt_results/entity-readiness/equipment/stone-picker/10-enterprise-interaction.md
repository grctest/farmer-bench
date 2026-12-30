# 10 — Interaction with the crop and enterprise served

Stage verdict: **Partially functional (source-verified)** — stone removal is real
and reaches harvest settlement, but the observation's potato grade forecast and
the settled grade do not agree on stone (**F-03**).
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Stone ceiling gate | `createOperationWorkOrder` refuses `stoneLoad <= stoneCeilingByCrop(cropId)` with `BELOW_STONE_CEILING` | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/engine/soil-grading.ts#stoneCeilingByCrop` | source-verified |
| Ceilings | potato/sugar-beet/dry-bean 0, small grains 1, sunflower/canola 2, default 1 | `stoneCeilingByCrop` | source-verified |
| Stone removal | `applyFieldOperationCompletion` `stone_pick` branch sets `stoneLoad = max(0, min(3, load) - 1)`; zoned path removes on final zone only | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/scheduler/zone-commit.ts` | source-verified |
| Young-stand trampling | stage planted/emergence/vegetative → `yieldPotentialPerAcre × 0.97` | `crop-operations.ts` | source-verified |
| Wet/frozen compaction | saturation > 0.85 → +0.05; temperature ≤ 0 → +0.03; notice `STONE_PICK_POOR_CONDITION` | same | source-verified |
| Survives into harvest | completion is persisted on `field.stoneLoad`; harvest reads `field.stoneLoad` | `src/farmbench/engine/crop-completion-harvest.ts` | source-verified |
| Harvest settlement uses stone | `stoneDockage = stoneBruiseDockagePct(load) × sensitivity` (4%/class × root 1.5); `gradingFactor` includes `stoneQualityFactor` | `crop-completion-harvest.ts` `stoneDockage` and `gradingFactor` | source-verified |
| Harvest damage link | `stoneDamageProbability(load)` from 0.1/class (max 0.3); on a strike posts repair quote `8,500¢ × max(1, load)` and machine downtime | `crop-completion-harvest.ts` stone strike block; `crop-zone-commit.ts` | source-verified |
| Observation before/after | field view publishes `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneBruiseDockageShare`, `stoneStrikeOddsPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct` | `src/farmbench/engine/observe-views.ts#projectFieldBlocks` | source-verified |
| `potatoBlightQuality` | `clamp(1 − 0.6 × pressure, 0.4, 1)` — takes only blight pressure, not stone | `src/farmbench/engine/crop-quality.ts#potatoBlightQuality` | source-verified |
| Forecast vs settlement | **mismatch**: `potatoFieldCureForecast` adds `stone*2` to daysDelayed and `stone*0.05` to blight/cumulative quality; `harvestQualityOverlay` settles `potatoCureOutcome` with none of those stone terms | `src/farmbench/engine/crop-quality.ts#potatoFieldCureForecast` vs `#potatoFieldCureOutcome` usage at harvest | source-verified |
| Below-ceiling consequence | refused before the order exists, so no charge/wear/compaction | `createOperationWorkOrder` | source-verified |

## Trace

- **Tool**: order creation (`start_work_order {operation:'stone_pick', fieldId}`)
  plus observation (`get_field_status` / `get_observation`).
- **Handler**: `createOperationWorkOrder` gate;
  `applyFieldOperationCompletion` mutation; `applyZoneCompletion` for zoned.
- **Engine mutation**: `field.stoneLoad` decremented one class; `compaction`
  uplift; `cropStand.yieldPotentialPerAcre` trample.
- **Scheduler/Night**: scheduler advances the order; on completion calls
  `applyFieldOperationCompletion`; the `runTick` invariants validate the field.
- **Persisted state**: `field.stoneLoad` (0..3), `field.compaction`,
  `cropStand.yieldPotentialPerAcre`, notices.
- **Observation/alert**: before/after stone and bruise-risk fields; poor
  condition notice; no alert for below-ceiling (refusal carries `stoneLoad` and
  `ceiling`).
- **Ledger/NAV**: stone pick itself posts no cash; downstream harvest quantity
  and value change; no double count because `stoneLoad` is singly stored.
- **Invariants**: `stoneLoad` bounded to 0..3 by
  `invariants-foundation.ts`.

## Finding

**F-03 (Medium) — STONE-01:** `potatoFieldCureForecast` folds stone into the
predicted potato grade (days delayed, blight pressure, cumulative quality) while
the harvest settlement calls `potatoCureOutcome` without those stone terms.
The observation can promise a downgrade that settlement never charges; only the
quantity dockage and `gradingFactor` carry stone into the lot. Fix by passing
the same stone adjustments into the settled `potatoCureOutcome` inputs (single
authority) or removing stone from the forecast.
