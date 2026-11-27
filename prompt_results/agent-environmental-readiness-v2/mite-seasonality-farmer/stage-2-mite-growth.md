# Stage 2 — Mite growth (mite seasonality)

**Intent.** Does mite pressure rise in warm brood months and stall in cold months, or is it a flat constant?

**Source-verified chain.** `apiary-quality.ts#varroaSeasonFactor:88` = `(0.08 + 0.92*exp(-((day-190)/70)^2)) * thermal(tMaxC)` with optional thermal factor `0.5+0.5*clamp((tMax-5)/20)`. `bees.ts:1114-1118` passes `varroaSeasonFactor(day, wx.tMaxC)` with catalog `daily_mite_growth=0.001` and `MITE_SEASONAL_GAIN=26`, divided per tick (×4 ticks/day): peak ≈0.026/day, winter ≈0.002/day. `updateColony:339-352` multiplies by a health feedback floor 0.15 and caps mite at 1, then debits health 0.5/tick above 0.5.

**Runtime probe:** `varroaSeasonFactor(190)=1`, `(15)=0.082`; starting 0.1 and no treatment, the 0.5 damage gate is reachable in roughly two warm weeks, while winter growth is an order of magnitude slower.

**Verdict:** seasonality is live and consequential; the "flat constant" older claim is stale. No finding at this stage.
