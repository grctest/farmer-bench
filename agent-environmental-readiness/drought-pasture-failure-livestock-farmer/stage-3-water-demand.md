# Stage 3 — Water demand

Drought is supposed to raise per-head water demand and consume water reserves. This stage verifies the multiplier, the reserve debit and whether the cost is real.

## What works

- **The multiplier is applied in the nightly tick.** `advanceHerdForTick` passes `waterLPerHead: (animal.daily_water_l_per_head / 4) * (drought ? 1.5 : 1)` into `updateLivestock` (`src/farmbench/engine/livestock-tick.ts:801-802`). The `drought` boolean reaches this function from `createLivestockSystem` (`livestock.ts:306-310,450`; tick destructure at `livestock-tick.ts:288`). This is real state mutation, not a notice.
- **The debit is real.** `updateLivestock` computes `waterNeeded = head * waterLPerHead`, caps consumption at the physical reserve, and writes `waterReserveL = group.waterReserveL - waterConsumedL` (`src/farmbench/engine/livestock.ts:199-225`). The drought multiplier therefore drains the reserve 1.5× faster while active.
- **Shortfall drives mortality and health.** When `group.waterReserveL < waterNeeded`, `starved` is true, `shortfallMortalityRate` includes `(1 - waterSufficiency) * 0.035` (`livestock.ts:226-237`), and `healthPct` drops by 2.5 for the tick (`livestock.ts:247-249`). `conditionDrift` is called with the computed `waterSufficiency` (`livestock.ts:250-255`) and applies its own water-shortfall condition debit (`src/farmbench/engine/livestock-reserves.ts:156-159`). [[lat.md/nutrient-herd-detail#Reserves and mortality]]
- **Water quality/freeze seams are real too.** `waterFreezeFraction` and the `sizeWater` trough/flow sizing are wired into the tick and the `manage_livestock action=water` handler (`livestock-tick.ts:75-80`; `registry-livestock.ts:1117-1121,1127-1164`).

## What is broken or missing for an agent

- **Water can be refilled for free, so the penalty has no price.** `manage_livestock action=water` with `quantityL` adds `quantityL` straight to `herd.waterReserveL` and records a care task, but posts **no ledger entry** (`src/farmbench/tools/livestock/registry-livestock.ts:1107-1176`). An agent can top up water every phase at zero cash cost, neutralising the 1.5× demand entirely. The persona's "water demand decides survival" edge collapses to a scheduling chore.
- **The agent cannot see the elevated demand.** The ×1.5 exists only inside the tick (`livestock-tick.ts:802`); no field or observation carries the effective per-head demand, and the depth tool's `waterDaysRemaining` uses the base rate (`registry-livestock-depth.ts:172`), overstating cover during drought (stage 1, F-06).
- **The 1.5× is a flat constant, not a calibrated severity curve.** `droughtSeverityForState` returns exactly `1` when the event is active (`src/farmbench/engine/water-rights.ts:244-245`), and the livestock multiplier is a hard-coded `1.5` regardless of event `severity` ('high') or duration. A one-day and a seven-day drought cost the same per-head rate.

## Fix

Price water delivery: post a balanced ledger debit (utilities/feed) in the `quantityL` branch of `manage_livestock` water and cap refill by an installed source/well capacity (reuse `wellCapacityMm`/`droughtSeverityForState` in `water-rights.ts:232-245,805`). Export the drought water multiplier as a named constant (e.g. `DROUGHT_WATER_DEMAND_MULTIPLIER`) in `grazing.ts` or `livestock-reserves.ts`, use it in both `livestock-tick.ts:802` and the depth-tool cover calculation, and expose it on the herd observation. Scale the multiplier by event severity rather than a flat 1.5.

See [findings-and-fixes.md](findings-and-fixes.md) F-04, F-06.
