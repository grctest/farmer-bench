# Stage 4 - Shared asset

The cooler or generator must be debited once per use across all three enterprises, with wear, fuel and power following the same state.

## Trace

- **Exposed.** `build_structure`/`repair_structure` for the flower cooler, `buy_automation`/`buy_infrastructure` for the generator, `refuel_generator`, `service_cooler`, `get_power_status`, `get_enterprise_status`.
- **Reachable.** The flower cooler is a structure (bunch capacity, holding temperature, condition, linked infrastructure asset). The generator is an infrastructure/automation asset with one persisted kW/fuel record in the power seam.
- **Executed.** `flowerCoolerCapacityGate` computes held bunches from persisted flower lots for the one cooler structure and refuses over-capacity before harvest completes. Generator fuel is burned once per carried outage night in `advancePowerNight`, and automation asset condition wears once per use in `useAutomationAsset`.
- **Effective.** Shared use is serialized by persisted state: a second enterprise's flower lot consumes remaining cooler capacity, and the same generator kW/fuel serves all three enterprises' automation loads. Power availability is one decision (`powerAvailable`) for the whole farm.
- **Observable.** Cooler capacity/held/remaining, paused automation assets, generator reserve hours and low-reserve alerts.
- **Settled.** Fuel posts once to `utilities`/cash per night; cooler repair posts once; no enterprise gets a second debit for the same use.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Cooler capacity | harvest/storage | `flowerCoolerCapacityGate` | held bunches | structures, lots | - | [[src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate]] | source-verified |
| Cooler service | `service_cooler` | dairy/cooler handler | capacity, condition | cooler seam | service cost | [[src/farmbench/engine/dairy-operations.ts]] | source-verified |
| Generator fuel | Night | `advancePowerNight` | fuel, countdown | `power` | utilities/cash | [[src/farmbench/engine/power-system.ts#advancePowerNight]] | source-verified |
| Asset wear | Night | `useAutomationAsset` | condition -1 | automation assets | - | [[src/farmbench/engine/automation-assets.ts#useAutomationAsset]] | source-verified |
| Power gate | automation | `powerAvailable` | - | power, assets | - | [[src/farmbench/engine/power-system.ts#powerAvailable]] | source-verified |

## Findings in this stage

- **TESC-01 (Medium):** shared-asset costs are debited once at farm level with no enterprise attribution (see settlement).

## Result

**Fully functional for single debit.** Wear, fuel and power follow one persisted record per asset. Attribution is farm-level only. Not runtime-probed.
