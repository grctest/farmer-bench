# Stage 2 - Harvest moisture

Trace `drydownMoisture` from field conditions into the lot, and whether the agent
can observe it.

## Trace

`drydownMoisture(initialMoisturePct, days, ratePctPerDay=0.5)`
(`src/farmbench/engine/harvest.ts:250`) projects field drydown, floored at
`min(8, initial)`. Its only caller is `moistureSettlementPreview`
(`harvest.ts:1036`), which is called from the observation sales slice
(`observe-views.ts:819`) and the elevator-comparison readout
(`tools/registry/logistics.ts:1863`). So the projection is displayed, never
consumed by settlement.

The **actual** harvest moisture on the lot is `settledHarvestMoisturePct`
(`crop-completion-harvest.ts:1332`) and is stored as `lot.moisturePct`
(`harvest.ts:853`, `:920`). It is that stored value, not `drydownMoisture`, that
`sell_spot` reads for the severe gate, shrink and drying fee
(`markets-tool-sell-spot.ts:485`, `:526`, `:540`).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Projection | `drydownMoisture` | harvest.ts:250 | source-verified |
| Only caller | `moistureSettlementPreview` | harvest.ts:1036 | source-verified |
| Preview consumers | observation; logistics readout | observe-views.ts:819; logistics.ts:1863 | source-verified |
| Settled moisture | `settledHarvestMoisturePct` on lot | crop-completion-harvest.ts:1332; harvest.ts:920 | source-verified |
| Settlement reads lot moisture | sell_spot | markets-tool-sell-spot.ts:485-545 | source-verified |

## Assessment

The agent can observe a projection and the real lot moisture; `drydownMoisture`
itself does not drive settlement (F14-2).
