# Stage 5 — Varroa carryover (winter colony survival)

**Intent.** Mite pressure entering winter should compound losses (`lat.md/livestock.md#Apiary`, `lat.md/precision-agronomy.md`).

**Source-verified [S].** `bees.ts:1115-1116` grows mites by `rules.daily_mite_growth × varroaSeasonFactor(day, wx.tMaxC)`, so warm brood months drive growth and cold months stall it. `winterLossFraction` takes `miteLevel` at the day-365 loss roll (`bees.ts:1388`). Mite alerts at `bees.ts:766-775`.

**Runtime probe [R].** `varroaSeasonFactor(190)=1`, day 1 ≈0.081, day 365 ≈0.082 — seasonal, not a flat constant.

**Findings.** No new finding at this stage for the winter lens (the summer-alert issue belongs to the mite-seasonality lens). Varroa carryover into winter is live and confirmed.
