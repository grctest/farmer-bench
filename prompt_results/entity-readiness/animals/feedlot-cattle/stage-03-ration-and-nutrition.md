# Stage 3 — Ration and nutrition

Verdict: works. Evidence: source-verified.

`SPECIES_RATIONS.feedlot:73-77` requires `cattle-grain` + `hay`, substitute `silage`; `evaluateRation:194` scores the pair, `rationSwitchPenalty:380` is charged at `livestock-husbandry.ts:372`, and `heatIntakeFactor` is consumed at `livestock-tick.ts:236-237`. Catalog demand: 10 kg feed and 40 L water per head/day.

Grass-only finish: `beefCarcassGrade:229-239` calls `evaluateRation('feedlot', components)` and caps an incomplete ration at `standard`, so a grass-only pen visibly grades lower at sale rather than merely receiving a note — the stale "dormant" concern is resolved. Water restriction lowers intake by 0.1 (`livestock-ration.ts:842`) but shares the generic no-hard-gate issue noted for broilers.
