# Stage 6 — Harvest and grade

**Question:** does bloom-driven flow change extractable honey, grade and cash?

**Source-verified mechanics:**
- `src/farmbench/tools/livestock/registry-livestock-bees.ts:156` routes `manage_bees action=harvest` to `harvestApiaryHoney` (`registry-apiary-harvest.ts:62`, evening only).
- `registry-apiary-harvest.ts:114-166` — `harvestCapacity` (`apiary-quality.ts:817`) caps the lot at `min(honeyKg, extractionCapacityKg, storageCapacityKg)`; bloom-driven `honeyKg` therefore changes extractable volume and the cash line (`:168-180` labour cost, `:344,376` lot/result).
- `:225-250` — `honeyGrade` uses persisted moisture, floral purity, smoke taint, crystallization and residue; caller `moisturePct`/`smokeTaintPct`/`tempC` etc. are ignored (`ignoredGradeArgs` at `:203-211`).
- Sale: `sell_product`/`sellLivestockProduct` uses catalog price × state-derived grade multiplier; caller price keys are rejected (`registry-livestock-sales.ts:383-396`).

**Assessment:** Extractable honey and cash are genuinely bloom-dependent. **Grade is not directly bloom-dependent** — a low-flow but clean lot keeps grade A; the only indirect route is persisted `honeyFloralPurityPct` from `advanceHoneyStorage` (`lat.md/livestock.md:55`). The prompt's "grade" link is therefore source-verified as indirect/absent.

**Fix (LOW):** state the indirect purity path in `lat.md/enterprise-economics.md#Apiary quality`, or derive purity partly from the bloom source at harvest through one authority.
