# Stage 3 — Ration and nutrition

**Verdict: fully functional (source-verified).** `layer-ration` required, `cattle-grain` substitute; adequacy, switch penalty and heat intake are consumed at the tick.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_RATIONS.layer` | source-verified | `livestock-ration.ts:57-61` (required `layer-ration`, substitute `cattle-grain`) |
| `evaluateRation` / `rationSwitchPenalty` | source-verified | `livestock-ration.ts:194,380`; `livestock-husbandry.ts:290,372` |
| Heat intake | source-verified | `heatIntakeFactor` consumed `livestock-tick.ts:236-239` |
| Intake → eggs/condition | source-verified | `livestock-tick.ts`, `species-husbandry.ts#collect_eggs` |

`layerFeedIndex`/photoperiod seasonality live in `poultry.ts#layerProductionFactor`. No runtime probe.
