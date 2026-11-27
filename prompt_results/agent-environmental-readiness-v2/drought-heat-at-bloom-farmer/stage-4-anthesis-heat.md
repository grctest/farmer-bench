# Stage 4 — Anthesis heat (drought-heat at bloom)

**Intent.** Extreme heat during flowering should blast pollination and kill the stand (`lat.md/crops.md#Planting timing and weather losses`, `lat.md/events-markets.md#Events`).

**Source-verified chain.** `agronomy.ts#createAgronomySystem:775` resolves field-local weather (`:1185, 1561`) and, for a flowering stand with a heat group, increments `floweringHotDays` on nights above `heatDomeTriggerC = max(35, crop threshold)` (`:1299-1318`) and calls `floweringHeatYieldFactor` (`:1319`), folded into `thermalQuality` (`:1511-1515`). Stand failure requires `stage === 'flowering'`, `tMax > heatDomeTriggerC` **and** `floweringHotDays >= HEAT_DOME_REQUIRED_HOT_DAYS` (5) (`agronomy.ts:1404-1415`; `events.ts#HEAT_DOME_REQUIRED_HOT_DAYS:158`). The heat-dome *event* likewise needs a 5-day ≥35 °C streak (`events.ts#hotDayStreak:163, #createEventSystem:322-327`). `FLOWERING_HEAT_RULES` (`timing-curves.ts:595`) thresholds: corn/soy 35 °C, small grain 32 °C, sorghum 38 °C; `CALIBRATED_EXTREMES#heat_dome` (`calibrated-weather.ts:313-321`) is the 1-in-6 band.

**Runtime probe (pure functions).** `floweringHeatYieldFactor('corn','VT_R1',37,3)=0.775` (live yield loss is reachable); 34 °C → 1. Max consecutive ≥35 °C days on seed 1: neutral 2, drought 2, heat 3 — **below the 5-day kill gate**. Some seeds with a heat regime reach 5 (e.g. seed 6), so the gate is not globally dead, just unreachable on the audit seed.

**Finding (High).** Yield-level heat loss is live, but the headline "heat blasts pollination"/stand-kill never fires on seed 1. **Fix:** lower `HEAT_DOME_REQUIRED_HOT_DAYS` to a reachable streak or arm the kill from the rolled `heat_dome` event rather than a separate 5-day streak.

**Low.** `timing-curves.ts#floweringHeatFactor:269` is a dead legacy curve (no production callers); `agronomy.ts.new` is a stale duplicate. Remove both.
