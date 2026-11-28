# Stage 6 — Harvest and grade (bloom calendar)

## Intent

`lat.md/livestock.md` intends bloom-driven flow to change extractable honey, grade and settlement.

## Verified implementation

- `manage_bees harvest` settles a graded lot with `harvestCapacity` and `honeyGrade` (`registry-apiary-harvest.ts:215-259`; `apiary-quality.ts:123`). `source-verified`.
- Bloom affects honey **quantity** through the daily flow (stage 5) and therefore cash at settlement. `source-verified`.
- Grade reads moisture/purity/crystallization/residue/smoke; it does not read bloom. `source-verified`.

## Verdict

**Partial.** Quantity and cash react to bloom; grade does not. Finding **F3** (LOW) — document the indirect storage-purity route or derive purity from the bloom source at harvest with one authority.
