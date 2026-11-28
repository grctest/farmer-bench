# Stage 4 — Anthesis heat (drought-heat at bloom)

**Intent.** Extreme heat during flowering should blast pollination and kill the stand (`lat.md/crops.md#Planting timing and weather losses`, `lat.md/events-markets.md#Events`).

**Source-verified chain [S].** `agronomy.ts#createAgronomySystem:775` resolves field-local weather, and for a flowering stand with a heat group increments `floweringHotDays` on nights above `heatDomeTriggerC = max(35, crop threshold)` (`agronomy.ts:1299-1318`), calls `floweringHeatYieldFactor` (`:1319`) and folds it into thermal quality (`:1511-1515`). Stand failure needs `stage === 'flowering'`, `tMax > heatDomeTriggerC` **and** `floweringHotDays >= HEAT_DOME_REQUIRED_HOT_DAYS` (5) (`:1404-1415`; `events.ts:170`). `FLOWERING_HEAT_RULES` (`timing-curves.ts:595`) sets corn/soy 35 °C, small grain 32 °C, sorghum 38 °C; `CALIBRATED_EXTREMES#heat_dome` (`calibrated-weather.ts:283`) is the 1-in-6 band consumed by `events.ts#heatDomeArmedForYear:196`.

**Runtime probe [R].** `floweringHeatYieldFactor('corn','VT_R1',37,3)=0.775` (live yield loss); 34 °C → 1. Max consecutive ≥35 °C days on seed 1 year 1 = 2 for neutral, drought and heat regimes — **below the 5-day kill gate** (stale audit's "3 heat" corrected).

**Findings.**
- **High (F34-01) [S]/[R]** — yield-level heat loss is live, but the headline anthesis *kill* never fires on seed 1. **Fix:** lower `HEAT_DOME_REQUIRED_HOT_DAYS` or arm the kill from `heatDomeArmedForYear` rather than an independent streak.
- **Low (F34-08) [S]** — `timing-curves.ts#floweringHeatFactor:269` is a dead legacy curve (no production callers); `agronomy.ts.new` is a stale duplicate. **Fix:** remove both.
