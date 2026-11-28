# Stage 3 — Ration and nutrition

Verdict: works. Evidence: source-verified.

`SPECIES_RATIONS.beef_cow_calf:68-72` requires `hay` + `mineral-mix`, substitutes `silage`/`cattle-grain` — matching the prompt (the catalog's `feed` list additionally names layer-ration but the engine authority is `SPECIES_RATIONS`). `evaluateRation:194` scores the pair; `rationSwitchPenalty:380` is charged at `livestock-husbandry.ts:372`; `heatIntakeFactor` is consumed at `livestock-tick.ts:236-237`. Catalog demand: 12 kg feed and 50 L water per head/day.

`advanceHerdDetail` (`livestock-detail-tick.ts:107`, called at `livestock-tick.ts:1491`) translates intake into condition/milk; a thin cow fails the breeding BCS 2.5 gate. Reserves and water are observed via `reserveQualityReport` (`observe-alerts.ts:2124-2161`). A THI-specific conception penalty is C-F1.
