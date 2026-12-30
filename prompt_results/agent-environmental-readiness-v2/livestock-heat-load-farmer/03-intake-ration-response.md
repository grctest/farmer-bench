# 03 — Intake and ration response

**Stage question:** does heat reduce intake, and do gain and milk math follow from the cut — once, not twice?

## What works

- **Heat reaches gain and milk.** In the Night tick, `thermalReserveForHerd` computes `thermalFactor = heatFactorForHerd(...)` from the day's `tMaxC`, RH, ventilation, density and water (`src/farmbench/engine/livestock-tick.ts:258-280`). `effectiveDiscipline.gainMultiplier` and `effectiveYieldMultiplier` both include `thermalFactor` (`livestock-tick.ts:917-947`), and `productUnitsPerHead` uses `yieldMultiplier` for both dairy milk and layer eggs (`src/farmbench/engine/livestock-tick-helpers.ts:493-574`). `runtime-probed`: a 20-head dairy arm on a complete TMR with no shelter produced less on hot days than the same arm with `shelterKind: 'barn'` + `airflowHours: 16` (see [04-shelter-mitigation.md](04-shelter-mitigation.md)).
- **Managed herds pay once.** For a managed herd, `herdDiscipline` (`livestock-husbandry.ts:170-270`) multiplies `gainMultiplier`/`yieldMultiplier` by the heat factor, then the tick divides by `thermalFactor` and reapplies it once (`baseGainMultiplier = discipline.gainMultiplier / thermalFactor`; `effectiveYield = baseYield × parasite × thermalFactor`). The probe's managed layer at 41 °C showed `productUnits` at `0.7x` — exactly `heatIntakeFactor(41)`.
- **Extras are wired.** `heatFactorForHerd` adds ventilation relief (`+0.12` at 16 h), density penalty, water-availability penalty and wind/lee shelter recovery. The `HERD_ATTRITION` notice reports heat loss cents (`heatLossCents`), and `HUSBANDRY_DISCIPLINE` tells the agent "heat stress at 38.4 C: intake down to 0.7x before fertility or lives move" (`runtime-observed`).
- **State is persisted.** `thermalFactor` and `realizedLossCents` are persisted on the herd (`livestock-tick.ts:153`, `:1790`).

## Broken or missing for an AI agent

1. **High: unmanaged layer flocks double-pay the heat penalty.** `livestock-tick.ts:869-875` adds `baselineHeatFactor = heatIntakeFactor(runWx.tMaxC)` for `speciesId === 'layer' && !herdUnderManagement(herd)`. But `herdDiscipline`'s early return for an unmanaged herd already returns `yieldMultiplier = heatFactor` (`livestock-husbandry.ts:260-270`). The tick then computes `effectiveYieldMultiplier = baseYieldMultiplier × baselineHeatFactor × parasite × thermalFactor`; the two heat factors multiply. `runtime-probed`: at 41 °C, the managed layer produced `35.7` units and the identical unmanaged layer produced `24.99` — a `0.70` ratio on top of the `0.70` heat cut, i.e. `0.49x`. The opening farm herd on seed 1 is an unmanaged layer flock, so this is the default experience.
2. **Rations are not heat-adjusted.** `evaluateRation` (`livestock-ration.ts:195`) and `herdRationStatus` (`:1547`) take no weather input; the daily feed and water requirements do not scale with the heat factor. The agent is told intake is down to 0.7x, but the ration card still demands the full amount and the engine still consumes the full ration while producing less. There is no "heat-adjusted ration" recommendation or water-need uplift.
3. **`heatIntakeFactor` does not cut feed consumption.** It cuts output only. An agent expecting to reduce offered feed in heat (a normal management response) has no state-level lever that matches the published "intake" language; the ration level is not sensitive to heat.
4. **No current factor in any readout.** `get_herd_status`'s `herdRationStatus` and `thermal` block expose neither `heatIntakeFactor` nor `thermalFactor`; only the after-the-fact notice string contains `0.7x`.
5. **Double-count only applies to layers.** The same unmanaged ratio for dairy/sheep/beef is `1.0x` (one factor), so the bug creates a species-specific, non-obvious distortion: feeding a layer flock a ration removes half its heat penalty.

## How to fix

- **Remove the double application** in `src/farmbench/engine/livestock-tick.ts:869-875`: delete `baselineHeatFactor` and its use in `effectiveYieldMultiplier` (`:917-924`). The tick already applies `thermalFactor` to every herd, both managed and unmanaged; the `herdDiscipline` early-return factor is divided out at `baseYieldMultiplier`. Add a regression test that runs a layer at `tMaxC = 38` managed and unmanaged and asserts the yield multiplier equals `heatIntakeFactor` once (`~0.7`, not `~0.49`).
- **Publish the factor.** Add `heatIntakeFactor`/`thermalFactor` to `herdClimateProjection` and to `herdRationStatus` so the card can say "intake 0.70x; feed 70% of listed need" rather than leaving the agent to parse a notice.
- **Make ration and water sizing heat-aware** if the published "intake" rule is intended to change feed demand: pass the factor into `herdRationStatus`/`evaluateRation` (or a new `heatAdjustedRation`) and expose an adjusted feed/water target. At minimum document explicitly that heat cuts output only, not consumption.
- **Unify the clamp**: the `0.35` hard floor in `heatIntakeFactor` should be a named published constant and reconciled with `HEAT_INTAKE_FLOOR`.

## Evidence

- `source-verified`: `src/farmbench/engine/livestock-ration.ts:936-1003`, `:1538-1580`; `src/farmbench/engine/livestock-husbandry.ts:170-275`; `src/farmbench/engine/livestock-tick.ts:258-300`, `:869-947`; `src/farmbench/engine/livestock-tick-helpers.ts:493-574`.
- `runtime-probed`: `probe-layer-double` at seed 1, day 143 (41 °C): managed layer 35.7 units, unmanaged 24.99, ratio 0.70; `heatIntakeFactor(41) = 0.70`; full-season dairy arms in [04-shelter-mitigation.md](04-shelter-mitigation.md).
- `runtime-observed`: `HUSBANDRY_DISCIPLINE` message "heat stress at 38.4 C: intake down to 0.7x …".
- Design recall: `lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/weather.md#Daily weather`.

