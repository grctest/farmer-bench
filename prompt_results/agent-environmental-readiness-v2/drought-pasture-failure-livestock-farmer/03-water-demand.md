# Stage 3 — Water demand

## Scope

Does the declared drought raise per-head water demand (1.5x) and actually consume water reserves?

## What the design says

- `lat.md/land-water.md` (Water operations): stock-water fills are capped at current-day need, using the drought multiplier.
- `lat.md/nutrient-herd-detail.md` (Reserves and mortality): reserves are capped at current-day need using `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`; water shortage drives condition and mortality.

## What the code does

- Constant: `src/farmbench/engine/livestock-reserves.ts#LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER = 1.5`.
- Tick need: `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` computes `waterNeedPerHead = (dailyWaterLPerHead / 4) * (drought ? 1.5 : 1)` (~line 349).
- Consumption: `herdSufficiency` passes `waterLPerHead: waterNeedPerHead` into `src/farmbench/engine/livestock.ts#updateLivestock`, which sets `waterNeeded = group.head * update.waterLPerHead` and `waterReserveL = group.waterReserveL - Math.min(usableWaterReserveL, waterNeeded)` — so the 1.5x demand actually drains the persisted reserve.
- Fill cap: `src/farmbench/tools/livestock/registry-livestock.ts` `manage_water` computes `dailyNeedL = head * dailyWaterLPerHead * (droughtActiveForState ? 1.5 : 1)` and rejects a fill above the remaining headroom.
- Care credit cap: `src/farmbench/engine/care.ts#creditCareReserves` uses the same multiplier for the `water` task cap.
- Tool descriptions (`manage_water`, `husbandry_task`) advertise "1.5x during drought".

## Probe evidence (fixed seed, tool/engine surface)

Share-40 L/day feedlot, 10 head (tick need 100 L / night wet):

| Arm | Water reserve drop after one night tick |
|---|---|
| No drought | 100 L |
| Active `drought` | 150 L |

Ratio = 1.5 exactly. Head count unchanged when reserves are ample.

## What works

- The 1.5x multiplier is applied in the authoritative nightly tick and physically consumes the water reserve.
- Fill and care caps use the same multiplier, so an agent cannot cheat the reserve ceiling.
- The drought flag is published in the tool descriptions so the agent knows the rule exists.

## What is broken or missing

1. **Drought water need is omitted from readouts** (F3): `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` computes `waterNeedL = herd.head * animal.daily_water_l_per_head / 4` with no multiplier, so the `STOCK_WATER_FROZEN` / `WATER_SYSTEM_FAILED` notice fires late (only when supply drops below the un-multiplied need).
2. **Cover days overstated** (F3): `get_herd_status` (`src/farmbench/tools/registry/foundation.ts`, `reserveQualityReport` call) and observation `herdDecisionProjection` (`src/farmbench/engine/observe-alerts.ts`) pass the catalog base `dailyWaterL`, so `waterDaysRemaining`, `waterShare` and `thirstTier` are not drought-adjusted (under-report demand by 1.5x).
3. **`severe_drought` does not apply** (F1): the multiplier is only reached through `droughtActiveForState`, which ignores `severe_drought`.

## Fixes

- Introduce a small shared helper, e.g. `dailyWaterNeedLPerHead(animal, drought)` returning `daily_water_l_per_head * (drought ? LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER : 1)`.
- Use it in `livestock-tick.ts#herdHasTickReserves`, `foundation.ts#herdStatus` and `observe-alerts.ts#herdDecisionProjection`, so every readout matches the tick.
- Surface a `droughtWaterNeedMultiplier` field (1 or 1.5) in `get_herd_status` and the herd observation.
- Extend `droughtActiveForState` to include `severe_drought` (F1).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: works in settlement; readouts inconsistent during drought.
