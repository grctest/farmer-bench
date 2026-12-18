# Stock-water freezing farmer - environmental readiness audit (re-audit)

Lens: hard freezes lock stock water, cut the drinkable share and block pasture
rotation, with heated troughs and reserve planning as the rescue. Fixed seed,
365 days, public tools.

This is a **post-remediation re-audit**: the previous report's findings were
re-checked against current `src/`, and the same lens was searched for new
issues. It is a **static** audit - no tests, no check chain, no 365-day
simulation was run (compute limit). No runtime probe was executed.

Evidence labels: **source-verified** (read in `src/`/`lat.md`),
**committed-artifact** (checked-in generated output), **runtime-probed** (none
in this report), **historical** (git metadata / previous report).

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-freeze-fraction.md](02-freeze-fraction.md) |
| 3 | [03-quality-reserves.md](03-quality-reserves.md) |
| 4 | [04-trough-heaters.md](04-trough-heaters.md) |
| 5 | [05-rotation.md](05-rotation.md) |
| 6 | [06-alerts.md](06-alerts.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The freeze mechanic is real and settles: `waterFreezeFraction` is one bounded
curve, frozen water stays in the physical reserve while only the drinkable share
is consumed, and the shortfall reaches production, condition drift, mortality
and rotation blocking. The trough heater is a real, priced, persisted action and
rotation in normal AI tool calls uses state-derived weather.

But the lens is not decision-clean. One 1,800-cent thaw (or a free
`heated: true` fill flag) grants **permanent** freeze immunity that dominates
the 3,500-cent heater (SW-1); every freeze alert is post-loss with no forecast
counterpart (SW-2); heating is computed three different ways with a paddock
heater counted globally in one path and ignored in another (SW-3); stock-water
tools read raw `dailyWeather` while the tick reads regime-aware weather (SW-4);
and the published nutrition projection and reserve alerts run at a constant
10 C with generic per-head needs (SW-5).

Counts: **0 fully resolved, 2 partially resolved, 3 still present, 15 new**
findings from the previous audit. Open total: 21 - 2 High, 9 Medium, 10 Low.

## Prompt implementation notes checked

- `livestock-constants.ts#WELFARE_MINIMUM_STANDARD` - **verified**: `50` at
  `src/farmbench/engine/livestock-constants.ts` line 8, re-exported by
  `livestock-welfare.ts` line 21 and consumed by health/processing/depth gates.
- `calibrated-livestock.ts#normalizeCalibratedSpeciesId` - **verified**:
  `src/farmbench/engine/calibrated-livestock.ts` line 173, used at lines 205 and 227.
- `weather.ts#weatherYearFor` - **exists but unreachable**: `weather.ts` lines
  1707-1726 with no callers anywhere (SW-18).
- Changed files - **partially verified**: in the working tree,
  `water-operations.ts`, `livestock-husbandry.ts`, `livestock-reserves.ts`,
  `livestock-tick-helpers.ts` and `observe-views.ts` carry remediation edits;
  `grazing.ts` and `livestock-tick.ts` match their last commit (Dec 16 01:33,
  before the previous audit), so no remediation touched them afterwards.
- "No prior finding is fully resolved" - **verified**: 0 resolved, H1 and L2
  partially, M1/L1/L3 still present.
- "Remaining high-priority caveat: rotation defaults `tMinC` to 10 and no
  proactive frozen-water alert" - **verified with nuance**: the proactive alert
  is still missing (SW-2, High); the rotation `?? 10` fallback remains but is
  not normally reached in AI-mode tool calls because the dispatcher supplies the
  run seed, so it is ranked Medium (SW-9).

## Key sources

`src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`,
`#reserveQualityReport`, `#reserveAlerts`; `src/farmbench/engine/water-operations.ts#waterSystemStatus`,
`#stockWaterHeated`, `#installTroughHeater`, `#checkStockWater`, `#waterOpsAlerts`;
`src/farmbench/engine/grazing.ts#rotationGate`, `#checkRotation`,
`#paddockWaterShare`, `#winterRationForHousing`;
`src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd`,
`#herdHasTickReserves`; `src/farmbench/engine/livestock-tick-helpers.ts#drinkableWaterShare`,
`#waterAvailabilityForHerd`; `src/farmbench/engine/livestock-husbandry.ts#effectiveWaterHeated`,
`#stockWaterOutage`; `src/farmbench/tools/registry/housing.ts#paddockTMinC`,
`#invokeHeatPaddockWater`; `src/farmbench/tools/registry/water-operations.ts`;
`src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock`;
`src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`,
`#environmentalReadinessAlerts`; `src/farmbench/runner/lifecycle-drivers-environmental.ts`
(stock-water lens); `lat.md/land-water.md#Water operations`,
`lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/weather.md#Forecasts`.
