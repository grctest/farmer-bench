# Stage 5 — Tillage and rotation

**Do tillage policy and rotation diversity change residue, erosion and weed pressure in a way the agent can use?**

## Intended behavior

`lat.md/crops.md#Tillage strategy and field plans` says whole-field tillage strategy is additive to per-pass physics: `TILLAGE_POLICIES` publishes per-system fuel/erosion/residue/compaction multipliers, `tillagePolicyFor` reads `field.tillageSystem`, and `applyFieldOperationCompletion` applies residue retention and fuel/wear scaling on `till` passes, terminating cover crops through biomass N and residue. `lat.md/land-water.md#Crop history and rotation` and `lat.md/crops.md#Crop quality and rotation memory` say rotation history and diversity drive penalties and acceptance, with `rotationPenaltyForFieldZone`, `rotationDiversityIndex` and `legumeNCreditForCrop` named. `lat.md/crops.md#Nutrients and fertilizer` credits legume rotations.

## What works now

- **Tillage policy is genuinely wired.** `TILLAGE_POLICIES` (`src/farmbench/engine/tillage-policy.ts:23`) and `tillagePolicyFor` (`:68`) return per-system multipliers; `tillagePolicySettlement` (`:92`) decays residue and eases compaction each tick without a pass. `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:888`) scales `residueKgHa` by `policy.residueRetention` and compaction by `policy.compactionFactor` on `till` (`:991-993,1052-1055`), cuts the seedbank ×0.9 (`:1017,1054`) and incorporates lime. The nightly erosion term is multiplied by `tillagePolicyFor(field).erosionMultiplier` (`src/farmbench/engine/agronomy.ts:717-724`). (WF-12, FIXED)
- **No-till is enforced.** `start_work_order {operation:'till'}` on a no-till field returns `TILLAGE_SYSTEM_CONFLICT` (`probe`), matching `lat.md/crops.md#Tillage strategy and field plans`. `set_tillage_system` and `get_field_budget`/`record_crop_plan` are exposed. Probe: `set_tillage_system reduced` + one till pass moved erosion 792.5 → 511.6 kg/ha and set `lastTillageDay`.
- **Rotation reaches settlement through one path.** `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts:275`) includes `rotationWeedPressure` (`:533`) at weight 0.04 and pathogen pressure at 0.08 (`:304-305`), and is fed into `managementQuality` in the agronomy tick (`src/farmbench/engine/agronomy.ts:1002-1010`). Zone-aware penalty `zonedRotationPenaltyFactor`/`rotationPenaltyForFieldZone` (`src/farmbench/engine/field-history.ts:338,360`) also reaches that quality path for realism fields.
- **`rotationAcceptance` is live** in the zone rotation path (`src/farmbench/engine/crop-zones.ts:901-919`) and the field-history zone store. Probe: `get_field_status` exposes the last four `fieldHistory` entries, so an agent can see prior crops.

## What is broken / missing now

- **`rotationDiversityIndex` is dead.** `src/farmbench/engine/field-history.ts#rotationDiversityIndex:120` has no production caller (grep across `src/`). Rotation diversity therefore does not itself change weed pressure; only the narrow `rotationWeedPressure` term (same-crop streak ×0.1, row-crop +0.08, legume-before −0.05) does, and it is capped at a 0.04 multiplier on quality.
- **`legumeNCreditForCrop` is dead.** `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop:924` and its `LEGUME_N_CREDIT_LB_AC` table (`:130`) have no callers. The legume rotation N credit advertised in `lat.md/crops.md#Nutrients and fertilizer` never reaches settlement (cover-crop termination uses `coverCropNitrogenCredit` instead).
- **No crop-rotation advisory tool exists.** `check_rotation` is a livestock-paddock rest check (`src/farmbench/tools/registry/housing.ts:589-596`); `rotationAcceptance`/`rotationDiversityIndex` are not exposed to the agent. A weed manager cannot ask "will this rotation suppress weeds?" before planting.
- **Tillage affects erosion but the yield lever is small.** `soilMemoryYieldFactor` discounts erosion by `min(0.15, erosionKgHa/20_000)` (`src/farmbench/engine/yield.ts:216`); with probe erosion ~792–511 kg/ha the discount is only ~4% → 2.6%, so the fuel/erosion tradeoff of no-till vs reduced is nearly free in score terms.
- **Field budgets are caller-supplied.** `record_crop_plan`/`get_field_budget` (`src/farmbench/tools/registry/field-work.ts:1240,1280`) price only the caller's `seedCostCentsPerAcre`, `chemicalCostCentsPerAcre`, etc.; they do not price the published tillage/weed-ladder economics, so a weed program cannot budget steel vs chemistry from the tool.

## Exact fixes

1. Wire `rotationDiversityIndex(fieldHistory)` into `managementQuality` at `agronomy.ts:999-1017` (e.g. multiply by `0.95 + 0.05×diversity`) and expose it through `get_field_status`.
2. Call `legumeNCreditForCrop(lastHistoryCrop)` at planting/termination settlement (`src/farmbench/engine/crop-operations.ts` / `crop-zones.ts`) so the published legume N credit reaches soil N, or remove the claim from `lat.md/crops.md#Nutrients and fertilizer`.
3. Add a `check_crop_rotation` read tool wrapping `rotationAcceptance` + `rotationDiversityIndex` + `refinedRotationQualityFactor`, with a weed-pressure preview.
4. Feed `WEED_TOOL_ECONOMICS` and tillage fuel/erosion multipliers into `get_field_budget` so the plan reflects actual weed-program costs.

## Status

WF-12 FIXED (High), WF-07 NEW (Medium), WF-10 NEW (Low).
