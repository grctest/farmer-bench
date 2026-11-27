# Soil-class ceiling stones farmer — agentic readiness audit (v2, original analysis)

**Verdict: Partially ready.** Core gap: two of the four grading levers are not applied at settlement — wet-ground compaction uplift is computed with a *static* saturation argument (so its wet amplifier never fires) and stale-lime ceiling drag is observation-only with its yield factor uncalled (and its 3-season window unreachable in a 365-day year).

- **Lens:** inherent soil grading — class yield ceilings, wet compaction, stone damage, stale lime — sets a production ceiling management cannot erase.
- **Method:** read current source; no live model provider; probes were read-only.
- **Design intent read:** `lat.md/enterprise-economics.md#Varieties and soil grading`, `lat.md/crops.md#Soil` + `#Yield and harvest`, `lat.md/precision-agronomy.md#Soil testing`/`#Variable rate`, `lat.md/land-water.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, shared docs.

## Stage index
| Stage | File | Status |
|---|---|---|
| 1 Soil class orientation | [stage-1-soil-class-orientation.md](stage-1-soil-class-orientation.md) | Works (class visible; multiplier implicit) |
| 2 Class yield ceiling on the crop plan | [stage-2-class-yield-ceiling-on-the-crop-plan.md](stage-2-class-yield-ceiling-on-the-crop-plan.md) | Works (applied at settlement) |
| 3 Wet-ground compaction uplift | [stage-3-wet-ground-compaction-uplift.md](stage-3-wet-ground-compaction-uplift.md) | Broken (static saturation) |
| 4 Stone damage and bruise dockage | [stage-4-stone-damage-and-bruise-dockage-at-harvest.md](stage-4-stone-damage-and-bruise-dockage-at-harvest.md) | Works (root crops only) |
| 5 Stale lime ceiling drag | [stage-5-stale-lime-ceiling-drag.md](stage-5-stale-lime-ceiling-drag.md) | Broken (observed only, unreachable) |
| 6 Profit | [stage-6-profit.md](stage-6-profit.md) | Partial (seed 1 loss, NAV lever exists) |

## What works now
- Class ceiling is applied to real settled yield: `soilClassYieldMultiplier(field.soilClass)` → `yieldPotential` (`src/farmbench/engine/crop-completion.ts:485,577`; `src/farmbench/engine/yield.ts:17-24`); opening field is class B (0.85 multiplier, `src/farmbench/catalog/data/parcels.json:5-14`).
- `stoneLoad` is seeded from texture at opening (`src/farmbench/engine/scenario.ts:442-445`); stone bruise dockage and damage probability reach harvest value/quantity and damage rolls (`src/farmbench/engine/crop-completion.ts:911-913,1087-1108,1253-1266`).
- Compaction and stone are priced into NAV (`src/farmbench/engine/scoring.ts:311-327`) with a `compaction_stone` lens counterfactual (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13`).
- Class, stone, compaction, lime status and WFPS are observable via `get_field_status`/`buildObservation` (`src/farmbench/tools/registry/observability.ts:250-315`; `src/farmbench/engine/observe-views.ts:1173-1217`).

## What is broken / missing
- `compactionUplift` is called with `saturation: field.soil.saturation` (static 0.24–0.51), never with the dynamic `waterFilledPoreSpace` parameter it supports (`src/farmbench/engine/crop-completion.ts:680-705`; `src/farmbench/engine/crop-operations.ts:1095-1102`). Its `wet` amplifier (`>0.85`) and the `saturation > 0.85` hard-coded term therefore never fire; only the dry weight/pressure terms apply.
- `limeStalenessYieldFactor` and the combined `soilGradingQualityFactor` have no callers; `limeStaleStatus` feeds only observation (`src/farmbench/engine/soil-grading.ts:270-297`; `src/farmbench/engine/observe-alerts.ts:1301-1313`). `LIME_STALE_DAYS = 3×365` is unreachable in a single scored year.
- Seed 1 is unprofitable (−470,673¢) in `docs/reference/scripted-year-baseline.json`.

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).
