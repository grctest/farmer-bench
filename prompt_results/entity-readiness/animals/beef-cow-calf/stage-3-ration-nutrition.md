# Stage 3 — Ration and nutrition (beef cow-calf)

Intent: hay + mineral-mix at 12 kg/50 L; silage/cattle-grain substitutes; switch shock; BCS gate.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| SPECIES_RATIONS | runtime-probed + source-verified | `livestock-ration.ts:68-72` required `['hay','mineral-mix']`, substitutes `['silage','cattle-grain']`; `evaluateRation` scores required pair complete, grain-only/hay-only lower. |
| 12 kg / 50 L | source-verified | `animals.json beef_cow_calf.daily_feed_kg_per_head=12`, `daily_water_l_per_head=50`. |
| Switch penalty | source-verified | `rationSwitchPenalty:380` → `livestock-husbandry.ts:372`. |
| Heat intake | runtime-probed | `heatIntakeFactor({tMaxC:35,relativeHumidityPct:80})=0.813`; live tick callers `livestock-tick.ts:236-237`. |
| BCS gate | source-verified | `BREEDING_WINDOWS.cow.minConditionScore=2.5` (`livestock-breeding.ts:36`); `breedingReady:45-58`. |

## Works / gaps
Ration scoring and intake are consumed at tick; thin cow fails breeding gate by construction. Dispatcher reachability not re-probed.

## Fix / regression
Expose ration completeness and `daysOpen` in observation. +: hay+mineral complete; −: grain-only lower output and switch mid-winter costs gain.
