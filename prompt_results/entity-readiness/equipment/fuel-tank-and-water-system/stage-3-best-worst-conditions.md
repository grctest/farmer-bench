# Stage 3 — Best and worst conditions

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| Best case: full machine tank, winter grade, bulk order | source-verified | `machinery-logistics.ts:206-260`; `#scheduleFuelDelivery:531` | Reachable/Effective |
| Bulk tiers are selected by order size only | source-verified | `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS:4`, `#fuelBulkDiscountRate:15-23` | Effective |
| Worst case: emergency pump fill at +20¢/L | source-verified | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L:816`; `machinery-logistics.ts:261-263` | Effective |
| Worst case: stock water frozen under cold | source-verified | `livestock-reserves.ts#waterFreezeFraction:100-109`; `livestock-tick.ts:237-245` | Effective (detail-gated) |
| `buildObservation` was required to publish tank/reserve/price/freeze forecast | source-verified | `observe.ts#buildObservation:1669`; fuel block `127-145` publishes no price and no real level | Observable — FAIL |
| Freeze forecast exists for *fields*, not troughs | source-verified | `observe-views.ts#winterisationFreezeForecast:970-999`, used at `1199-1267` | Observable (partial) |
| Heated trough state is observable in herd view | source-verified | `observe-views.ts:1635-1654` | Observable |

## Full trace

- **Public tool/action + exact schema.** `refuel` with `{machineId, litres, source:'pump'|'yard', grade}`. `manage_water_ops` (`waterOpsToolEntries`, `registry/water-operations.ts:23`) with `mode/verb/action`, `herdId`, `fieldId`. `get_observation({mode})`; `get_machinery_status`.
- **Registration / availability predicate.** `refuelToolEntry` order 73 (`machinery.ts:1506`), wrapped by `withDryRun` because domain `machinery` is in `DRY_RUN_DOMAINS` (`tool-domains.md#dry-run`). `manage_water_ops` registered at `registry.ts:185`. No state predicate blocks bulk orders beyond cash/capacity.
- **Handler.** `machinery-logistics.ts:192-471` (quote at `:217-225`, pump at `:261-290`, yard at `:336-434`). Water: `engine/water-operations.ts#installTroughHeater:217-249`, `#checkStockWater:252-280`.
- **Engine mutation.** Pump/yard fill writes `machine.fuelTankL`; `winterDiesel` flag set; freeze stored on `herd.waterQuality.frozenFraction` by `livestock-tick.ts:237-245` using `herd.waterQuality?.heated === true || heatedTroughs.includes(herd.id)` (`:742`).
- **Scheduler / Night caller.** `deliverDueFuel` (`machinery-system.ts:536`) at morning; `advanceWaterOpsNight` resolves frost protection in shared night pass (`lat.md/land-water.md#water-operations`). Trough heater is immediate, not Night-bound.
- **Persisted state + invariants.** Fuel grade `'summer'|'winter'` declared on `MachineState` (`scenario.ts#declare module:32-36`); `waterFreezeFraction` bounded 0..1; `invariants-extra.ts#assertWaterOpsState` caps `heatedTroughs` at 16 (`:920`).
- **Observation / alert.** Phantom fuel view (`observe.ts:127-145`); real machine view (`registry/machinery.ts:260-275`); `observe-alerts.ts:927` cold-start alert; herd frozen readout (`observe-views.ts:1635`).
- **Ledger / NAV settlement.** Pump premium posted to `fuel_expense`; bulk discount embedded in `fuelDeliveryCostCents` gross-minus-rounded-discount (`fuel-pricing.ts:30-42`); stock-water freeze has **no** direct ledger posting, only herd-health consequences in cohort detail.
- **Evidence class.** `source-verified`; catalog 118¢/L `committed-artifact`.

## Stage verdict

**Partially functional.** Best/worst economic and weather variables are computed from live state, but the required `buildObservation` publication of tank level, reserve and price is absent (`FTW-01`), and the winter freeze consequence is not live in the default `standard` herd path (`FTW-04`).
