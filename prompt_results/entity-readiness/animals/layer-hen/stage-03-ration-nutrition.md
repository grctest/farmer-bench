# Stage 3 — Ration and nutrition: good and bad (layer)

Intent: layer-ration at 0.11 kg + 0.25 L water, cattle-grain substitute at lower value, seasonal `layerFeedIndex`, switch penalty.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| SPECIES_RATIONS layer | runtime-probed | `livestock-ration.ts#SPECIES_RATIONS:57-62` `required:['layer-ration']`, `substitutes:['cattle-grain']`. Probe `evaluateRation('layer',['layer-ration'])` → `{complete:true, outputMultiplier:1}`; `['cattle-grain']` → `{complete:false, substituteOnly:true, outputMultiplier:0.7}`. |
| Switch penalty live | source-verified | `rationSwitchPenalty:380` called by `livestock-husbandry.ts:372`. |
| Seasonal feed index live | source-verified | `layerFeedIndex:1011`; callers `grazing.ts:840`, `registry-livestock.ts:660,767`. |
| Heat intake live | runtime-probed | `heatIntakeFactor({tMaxC:35,relativeHumidityPct:80})=0.813`, `heatIntakeFactor(38)=0.7`; consumed by `livestock-tick.ts:236-237,739` and `livestock-husbandry.ts:214`. |
| Catalog rates | source-verified | `animals.json layer`: 0.11 kg feed, 0.25 L water. |

## Works
Ration correctness and substitution are scored from persisted components; intake changes flow into the tick via `advanceHerdForTick:663` / `advanceHerdDetail:107`.

## Broken / missing
Water restriction is represented as a heat-intake lever (`waterAvailable:false` → −0.1 factor, `livestock-ration.ts:842`) and care-status penalty (`care.ts:284`), but no dedicated "waterer empty" tool-level rejection was probed. Dispatcher reachability **not re-probed**.

## Fix
Surface ration completeness, switch-penalty days and water status in `buildObservation` with the enabling `manage_livestock action:feed/water` tool.

**Regression:** positive complete layer-ration → multiplier 1; negative grain-only → 0.7 and switch mid-lay → extra penalty.
