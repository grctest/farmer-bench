# Stage 6 — Harvest and grade (drought-heat at bloom)

**Intent.** `manage_bees harvest`, honey grade and harvest capacity should translate drought-depressed nectar into less extractable honey and cash (`lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary`).

**Source-verified chain [S].** `harvestCapacity` (`apiary-quality.ts:817`) and `extractionLabour` (`:178`) are live; `manageBeesExtraction` (`registry-livestock-bees-actions.ts:1306`) settles honey lots. `honeyGrade` (`apiary-quality.ts:123`) responds to moisture/purity/crystallization/residue/smoke; `apiaryStorageQuality` (`:299`) grades stored honey using weather-driven storage conditions (`bees-winter-storage.ts:107-130`). Drought's effect enters via reduced honey gain at `bees.ts:1090-1098` (`forageIndex` × drought factor).

**Runtime probe [R].** Drought severity 0.8 cuts forage to 0.44 of clean, directly reducing honey kg put into storage and hence extraction volume and sale value.

**Findings.**
- **Low (F34-07) [S]** — food-safety honey view (`observe.ts:543-557`) reads stale `moisturePct`/`floralPurityPct` and reports default grade rather than the persisted `honey*` fields, so the agent's grade read after harvest can be wrong. **Fix:** read persisted field names.
- **Medium (F34-06) [S]** — `get_apiary_quality` omits storage/loss fields and drought basis. **Fix:** add to the quality row.

**Resolved (verified):** harvest capacity, extraction labour, lot grading and buyer-channel settlement are live and functional.
