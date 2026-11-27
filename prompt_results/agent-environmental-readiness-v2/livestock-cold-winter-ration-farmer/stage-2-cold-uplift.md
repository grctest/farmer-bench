# Stage 2 — Cold uplift

**Verdict: Fully ready.** Per-species cold uplifts are computed from real tMin and applied to production demand in the live tick.

## What works

- Constants: `RUMINANT_COLD_UPLIFT = 0.12`, `MONOGASTRIC_COLD_UPLIFT = 0.2` (`src/farmbench/engine/grazing.ts:92-95`).
- `src/farmbench/engine/grazing.ts#winterRationForHousing` (`:458-500`) applies the uplift to hay and silage kilograms whenever `tMinC < 0` and pasture is stalled (`livestock-ration.ts#silageNeedAdjustment` can further scale silage when quality is supplied).
- The live Night tick calls `winterRationForHousing` with the day's regime-aware `tMinC` (`livestock-tick.ts:768-802`); the stored per-head requirement replaces the baseline ration and is topped up from inventory through `topUpWinterReserve` (`livestock-nutrition.ts#topUpWinterReserve`), so extra winter feed really leaves the bins and costs money.
- For non-ruminants outside the stored-forage path, the tick applies the same uplift directly to `baselineNeedPerHead` (`livestock-tick.ts:803-813`).
- Reachability: fixed-seed probe found ~67–79 days/year with tMin ≤−5 °C on seeds 1–3, so the `<0 °C` gate fires in every published year.

## What is broken / missing for an agent

- The uplift is keyed only to `tMinC < 0`, with no severity gradient (a −1 °C and a −11 °C night impose the same +12%), and it is binary at the growing-season boundary (`isPastureGrowingSeason`).
- `silageQuality` (which would force more kilograms for poor forage) is accepted by the helper but the live tick call at `livestock-tick.ts:778-783` omits it; only the `get_winter_ration` read supplies it (`field-work.ts:1281-1292`).

## How to fix

- Add a graded cold band (e.g. 0/−10 °C) in `winterRationForHousing` and source `silageQuality` from the active silage lot in the Night tick.

## Citations

`lat.md/livestock-systems#Nutrition and growth`; `src/farmbench/engine/grazing.ts:92-95,458-500`; `src/farmbench/engine/livestock-tick.ts:761-814`; `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve`; `src/farmbench/engine/livestock-ration.ts:898-910`.
