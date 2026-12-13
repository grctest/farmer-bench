# Stage 5 - Stocking

Source-only: no probe. Claims **source-verified**.

| Element | Exact source | Detail |
| --- | --- | --- |
| Animal-unit conversion | `housing-grazing.ts#AU_PER_HEAD_BY_SPECIES` + `auPerHeadForSpecies` | beef/dairy 1.0, feedlot 0.6, sheep 0.2, swine 0.4, layer 0.005, broiler 0.004; unknown 1.0. |
| Aggregate pasture acres | `livestock-tick.ts:1280-1292` | Sum of `pastureAcres` where the field also has standing forage, falling back to all assigned acres. |
| Sustainable density | `SUSTAINABLE_AU_PER_HA[species] ?? 2` | Engine table. |
| Density | `housing-grazing.ts#stockingDensityAuHa` | AU / (acres x 0.404686). |
| Condition penalty | `housing-grazing.ts#overstockingConditionPenalty` | 0 at or below sustainable, linear to 2 points at double stocking, capped at 2. |
| Mortality uplift | `housing-grazing.ts#overstockingMortalityUplift` | `min(0.05, penalty x 0.01)` per day. |
| Applied in the tick | `livestock-tick.ts:1319-1327` -> `herdSufficiency`/`settleMortality` | Penalty reduces condition; uplift raises mortality at Night. |
| Caller labels | none | Density is state-derived; no caller argument is read. |
| Observable | `get_herd_status` publishes condition/health and reserve alerts, not AU/ha | The density number is hidden until its effect shows. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable partial, Settled pass (mortality), Repeatable pass.

Stage verdict: **fully functional mechanically**, with the prior F1 asymmetry: intake is demand-limited and taken field-by-field, while the density denominator counts every grazeable acre (PG-1). Adding a pasture field therefore lowers the density reading even if the herd never actually eats from it.
