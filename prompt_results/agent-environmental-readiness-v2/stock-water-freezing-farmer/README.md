# Stock-water freezing farmer - environmental readiness audit

Lens: hard freezes lock stock water, cut the drinkable share and block pasture
rotation, with heated troughs and reserve planning as the rescue. Fixed seed,
365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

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

Freeze fraction, drinkable share, reserve mortality, paid trough heaters and
rotation gating are all real. Alerts are reactive to a recorded check, and the
rotation read falls back to 10 C without a run context. One High, one Medium,
three Low.

## Key sources

`src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`,
`#reserveQualityReport`; `src/farmbench/engine/water-operations.ts#checkStockWater`,
`#installTroughHeater`, `#waterOpsAlerts`; `src/farmbench/engine/grazing.ts#checkRotation`,
`#paddockWaterShare`, `#rotationGate`; `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd`;
`src/farmbench/engine/livestock-husbandry.ts#effectiveWaterHeated`;
`src/farmbench/tools/registry/housing.ts` (lines 69-90, 698-703);
`lat.md/land-water.md#Water operations`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`.
