# Stage 5 - Energy cost: does irrigation power consumption debit cash as a real cost?

## What the docs intend

`lat.md/land-water.md#Irrigation timing`: `irrigationEnergyKwh` divides by pump efficiency at 1.8 kWh/ML and `irrigationEnergyCostCents` prices the result at 12 cents/kWh in whole safe-integer cents.

## What the source does

- `irrigationEnergyKwh` / `irrigationEnergyCostCents` (`water-rights.ts`, around the published constants at `:82-95`): `DEFAULT_ENERGY_KWH_PER_ML = 1.8`, `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12`, `DEFAULT_PUMP_EFFICIENCY = 0.65`; the tariff input is validated finite/non-negative (`water-rights.ts:819-821`).
- Applied at irrigation completion: `applyIrrigateCompletion` computes `energyKwh` and `costCents` from the applied mm, acres, well and the right's stored tariff (`water-rights.ts:1861-1878`), records an `IrrigationEventState` with `energyKwh`/`costCents` (`:1884-1892`), and posts `utilities` debit / `cash` credit, decrementing `finance.cashCents` (`water-rights.ts:2017-2032`).
- Projection: `get_water_status` pre-computes `projectedEnergyCostCents` for a planned pass (`tools/registry/water.ts:261-270`).
- Caller tariff is refused: `buy_water_right` lists `energyCostCentsPerKwh` in `ignoredArgs` (`tools/registry/water.ts:361-365`), and the water right stores the catalog source tariff (`water.json`: 12 for well, 11 for surface, 10 reclaimed).

## Live-caller chain

`irrigate_field` work order -> `applyIrrigateCompletion` -> `irrigationEnergyKwh` -> `irrigationEnergyCostCents` -> `postLedgerEntry(['utilities' debit, 'cash' credit])`.

## Assessment

Works: the cost side is real, settled in double-entry, and the caller cannot reprice it. The tariff is fixed at water-right purchase rather than read from the electricity catalog row, which is why the utility product is unused (see stage 4).

One consistency gap (F6): the expense posts even while `gridUp` is false, because the pumping path does not consult the power seam. If the intended model is that pumping needs grid power, an outage should refuse or reprice the order; if diesel backup is intended, that should be documented and the cost should use the generator fuel basis instead of the grid tariff.

Runtime status: not re-probed.
