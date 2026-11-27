# Stage 3 — Ration and nutrition (feedlot)

Intent: cattle-grain + hay at 10 kg/40 L, silage substitute, grass-only finish grades lower.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Ration | source-verified/runtime-probed | `SPECIES_RATIONS.feedlot:73-77` required `[cattle-grain,hay]`, substitutes `[silage]`; `evaluateRation` scores pair complete. |
| Catalog rates | source-verified | `animals.json feedlot`: 10 kg feed, 40 L water per head/day. |
| Switch penalty | source-verified | `rationSwitchPenalty:380` → `livestock-husbandry.ts:372`. |
| Grass-only grade hit | runtime-probed + source-verified | `beefCarcassGrade:209-243` caps grade to `standard` when `evaluateRation('feedlot',components).complete` is false; probe: finished grain+hay @650 kg → `prime`, grass-only @650 kg → `standard`. Live via `beefCarcassGradeForHerd:246-252` → `tools/registry/markets.ts:1239` and `animal-care.ts:1209`. |
| Heat/water | runtime-probed | `heatIntakeFactor(38)=0.7`, `waterAvailable:false` −0.1 (`livestock-ration.ts:842`). |

## Works / gaps
Grass-only penalty is genuinely priced at the outlet, not a note. Dispatcher reachability not re-probed.

## Fix / regression
Expose ration completeness and expected grade in pen observation. +: grain+hay → prime; −: grass-only → standard and lower cash.
