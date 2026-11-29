# Stage 3 — Ration and nutrition

**Verdict: fully functional (source-verified).** Cattle-grain+hay required, silage substitute, 40 L water, switch penalty and grass-only grade hit are live.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_RATIONS.feedlot` | source-verified | `livestock-ration.ts:73-77` |
| `evaluateRation` / switch penalty | source-verified | `livestock-ration.ts:194,380` |
| Heat/water intake | source-verified | `livestock-ration.ts:783-842`, `livestock-tick.ts:236` |
| Grass-only → lower grade | source-verified (now-fixed) | `livestock-processing.ts#beefCarcassGrade:229-239` caps incomplete ration at `standard` |

No runtime probe.
