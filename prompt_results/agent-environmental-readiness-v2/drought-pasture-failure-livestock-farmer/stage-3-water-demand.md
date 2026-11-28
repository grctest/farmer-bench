# Stage 3 — Water demand (drought–pasture failure)

## Intent

`lat.md/land-water.md` intends a declared drought to raise per-head water demand and consume water reserves.

## Verified implementation

- `herdSufficiency` applies the multiplier: `livestock-tick-helpers.ts:330` sets `waterNeedPerHead = (dailyWaterLPerHead / 4) * (drought ? 1.5 : 1)`, and the nightly tick passes `waterLPerHead: waterNeedPerHead` into consumption (`livestock-tick.ts:1139,1272`). `source-verified`.
- `livestock.ts:233-260` consumes `min(waterReserveL, waterNeeded)` and flags a shortfall. `source-verified`.

## Verdict

**Partial.** The stock-water notice path `herdHasTickReserves` (`livestock-tick.ts:365-412`) computes `waterNeedL = (herd.head * animal.daily_water_l_per_head) / 4` at `:372` **without** the 1.5× drought multiplier. A thirsty herd can therefore read `waterOk = true` in the notice gate while the sufficiency path charges 1.5×, suppressing the `STOCK_WATER_*` warning. This is finding **F2** (MEDIUM).

## Fix

Inject `drought: droughtActiveForState(state, clock)` into `herdHasTickReserves` and scale `waterNeedL` with the same helper used in `livestock-tick-helpers.ts:330`.
