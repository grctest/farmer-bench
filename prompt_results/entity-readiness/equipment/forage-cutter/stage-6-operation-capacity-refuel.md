# Stage 6 — Operation, capacity, buffers and refuel

Verdict: **Partially functional**. Diesel pricing, bulk tiers, the 5 L reserve, condition/weather-scaled burn and partial-field coverage are wired. The forage inventory path mints unlimited `hay` lots without consulting `storageCapacityAvailable`, so a full store does not block a cut/bale order (FC-06).

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `refuel`, `manage_forage`, `manage_storage`, `schedule_delivery`, `activate_work_order` registered |
| Reachable | Pass | `refuel` requires a machine id and positive integer litres; yard/pump/summer/winter choices validated |
| Executed | Pass | `fuelBurnAgainstReserve` draws burn and sets `dry` flag; scheduler pauses dry orders |
| Effective | Pass | 120¢/L fallback + 15¢/L delivery, 2%/5% bulk tiers, 5 L floor; `machineWorkRateFactor` scales acres/hour |
| Observable + recoverable | Pass | `FUEL_RESERVE_LOW`, `FUEL_DELIVERED`, `usableL`, `setupHint`, paused reason `machine refuel — tank dry` |
| Settled + durable | Pass | Fuel posting debits `fuel` and credits `inventory`/`cash` once; refuel posts `fuel_expense`/`cash` |
| Repeatable + economical | Partial | Storage buffer not binding; a full store cannot be observed as a blocker on the forage path |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Diesel 120¢ + 15¢ delivery, bulk tiers | `fuel-pricing.ts` (`DIESEL_PRICE_CENTS_PER_L`, `FUEL_DELIVERY_FEE_CENTS_PER_L`, `FUEL_BULK_DISCOUNT_TIERS`, `fuelBulkDiscountRate`, `fuelDeliveryCostCents`), re-exported at `machinery.ts:12-26` | shared quote `deliveredFuelPriceCentsPerL` (`machinery.ts:797-808`) | source-verified |
| 5 L reserve enforced | `machinery.ts:819,912-932` | `fuelBurnAgainstReserve` caps draw at `tank−5`, flags `dry` | source-verified |
| Rate scaled by condition/weather/hours | `scheduler/index.ts:587-620`, `machinery.ts:214-221`, `machinery-system.ts:192-203` | `productiveHours = hours × machineWorkRateFactor × (1−slip) × ownerFactor`; burn uses `machineFuelBurnL` | source-verified |
| Partial field stops at boundary | `work-orders.ts:847-863` (`advanceWorkOrder`), coverage invariants | acres-exact progress; completed zones committed | source-verified |
| Empty tank queues refuel | `machinery-system.ts:253-258,276-288` | `dry` set → `pauseWorkOrder(...,'machine refuel — tank dry')` | source-verified |
| Storage capacity helper | `storage-logistics.ts:229-234` (`storageCapacityAvailable`) | used only in `registry/storage.ts:711,717,1128,1156` for grain storage | source-verified |
| Forage bale has no capacity gate | `forage.ts:448-560` (`baleForage`), `forage.ts:639-660` | mints `L-FORAGE-*` lot and `hay` inventory lot with no capacity check or blocker notice | source-verified |
| Cutter has null catalog tank | `equipment.json:655` (`fuel_capacity_l:null`) | `refuel` falls back to `defaultFuelCapacityL()`=100 L (`machinery-logistics.ts:240-243`, `machinery.ts:953-968`) | source-verified |

## Full trace

1. **Public tool/action + schema.** `refuel({machineId?, litres, source:'yard'|'pump', grade:'summer'|'winter'})` (`machinery-logistics.ts:182-190`); `manage_forage({action:'schedule',operation:'bale_forage',storageId,...})`; `manage_storage` grain paths.
2. **Registration/availability.** `refuelToolEntry` order 73 in `machineryToolEntries`; `manage_forage` order 24.85 in field_work.
3. **Handler.** Refuel quotes via `dieselQuoteCentsPerL` (`machinery-logistics.ts:214-225`) and draws yard stock FIFO or schedules next-morning delivery; bale handler (`forage.ts:639-660`) calls `baleForage`.
4. **Engine mutation.** `fuelTankL`, `fuelCapacityL`, `winterDiesel` stamped on machine; scheduled `fuel_delivery` rows; baling appends forage lot + `hay` inventory lot with `storageQuality`.
5. **Scheduler/Night caller.** `deliverDueFuel` (`machinery-system.ts:536-612`) receives due fuel at morning; `createMachinerySystem.run` draws burn each active order and pauses dry machines.
6. **Persisted state + invariants.** Inventory lot quantities/values, `scheduled` fuel deliveries, `MachineState.fuelTankL`; `assertStateInvariants` validates ledger/inventory.
7. **Observation/alert.** `lowFuelReserveObservation` (`machinery.ts:888-905`), `FUEL_RESERVE_LOW`, `FUEL_DELIVERED`, `setupHint`; `manage_forage status` reports windrow moisture/quality/rain hits.
8. **Ledger/NAV settlement.** Refuel pump posts `fuel_expense`/`cash`; yard delivery posts `inventory`/`prepaid_expenses`; consumption posts `fuel`/`inventory` via `fuelConsumptionPosting` (`machinery.ts:770-794`); hay lots valued into inventory NAV.
9. **Evidence class.** Source-verified; no runtime probe.

## Findings

- **FC-06 (High):** storage capacity is not a buffer on the forage path; a full store neither blocks the order nor discloses a next enabling tool.
- **FC-11 (Medium):** cold exposure is gated on `fuelTankL !== undefined` (`machinery-system.ts:1087`), so an unrefuelled cutter silently escapes winter condition loss (see stage 9).
- Fuel schema keys (`litres`, `grade`, `source`) are not declared in the exported fallback schema (FC-14 family).
