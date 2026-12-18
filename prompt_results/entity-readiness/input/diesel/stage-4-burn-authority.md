# Stage 4 — Burn authority

Question: do field operations debit litres from the persisted tank through the
documented per-hour rate, never from a caller quantity?

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| E — Exposed | Pass | No refuel/work-order arg supplies burn litres; rates come from the equipment catalog and persisted machine state. |
| R — Reachable | Pass | Catalog `fuel_l_per_hour` is passed into the scheduler (`systems.ts:92-97`); opening machines are stamped full tanks. |
| X — Executed | Pass | `createMachinerySystem` debits `fuelTankL` through `fuelBurnAgainstReserve`; a dry tank pauses the order. |
| F — Effective | **Partial** | Litres are state-derived, but the matched cash posting prices burn with the delivery fee and bulk-tier function (D-04). |
| O — Observable | Pass | Per-machine fuel/reserve rows in `get_observation`; `dry`/`lowReserve` notices and enabling `refuel`. |
| S — Settled | Pass | Burn posts a balanced `fuel`/`inventory` (on-board) or `fuel`/`cash` (no-tank) expense. |
| P — Repeatable | Pass | Same clock/catalog/state gives the same burn; cold/exposure authorities are live. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Per-operation burn = hours × catalog rate × (1 + calibration + terrain + quality) | `src/farmbench/engine/machinery.ts#machineFuelBurnL:1552-1583` | source-verified |
| On-board burn draws only above the 5 L reserve and reports `dry` | `machinery.ts#fuelBurnAgainstReserve:1493-1513`, `machinery-system.ts:413-419` | source-verified |
| Rate comes from catalog `fuel_l_per_hour`, not a caller | `machinery-system.ts#fuelRateLPerHour:922`, `engine/systems.ts:88-97` | source-verified |
| Weight uplift is state-derived and live in the burn pass | `machinery.ts#machineWeightFuelUpliftPct:1320-1337`, `machinery-system.ts:1002` | source-verified |
| Cold wear and cold-start risk are live authorities | `machinery.ts#COLD_WEAR_MULTIPLIER:167`, `#COLD_START_UPSET_PCT:1585`, `#coldStartFailureRisk:1589-1595`; `machinery-system.ts:370`, `:439`, `scheduler/machine-capability.ts:273` | source-verified |
| Contamination uplift is published but `stampMachineFuelQuality` has no live caller | `machinery.ts#fuelQualityUpliftPct:2221-2230`, `#stampMachineFuelQuality:2238-2254`, `machinery-system.ts:440`, `:1010` | source-verified |
| Burn posting uses `fuelConsumptionPosting` → `deliveredFuelPriceCentsPerL` | `machinery.ts#fuelConsumptionPosting:1345-1375`, `#deliveredFuelPriceCentsPerL:1378-1389`; `scheduler/index.ts:2148`, `:2155`; `tools/registry/inputs.ts:1005-1008` | source-verified |
| `deliveredFuelPriceCentsPerL` lacks the `Math.max(120, quote)` floor used by delivery pricing | compare `machinery.ts:1385-1388` with `fuel-pricing.ts:52` | source-verified |
| Scheduler completion has a live `postWorkOrderCosts` caller | `scheduler/index.ts:2570-2577` | source-verified |
| Doc intent: discount applies to delivered quantity, not per-operation burn | `lat.md/machinery-labor.md#Fuel and logistics:29` | source-verified (design doc) |
| Tests pin burn litres to tank loss and dry-stall behavior | `lat.md/tests/unit-engine.md:1827`, `:1867-1869`, `:4331` | committed-artifact |

## Complete trace

- **Public tool:** work-order creation/activation surface (`tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts:966` reads `lowFuelReserveObservation(...).usableL`), `mix_tmr` (`tools/registry/inputs.ts`) and `refuel` for recovery. No burn-litre argument exists.
- **Handler / mutation:** `createMachinerySystem.run` (`machinery-system.ts:264-528`) computes `burnL` from `workOrderFuelBurnL`/`machineFuelBurnL` and writes `fuelTankL = fuelDraw.tankAfterL`; `postWorkOrderCosts` (`scheduler/index.ts:2127-2184`, caller `:2570`) prices the same burn.
- **Night / system caller:** machinery TickSystem and scheduler TickSystem (`engine/systems.ts`).
- **Observation:** `get_observation` per-machine fuel rows (`observe.ts:266-278`); `FUEL_RESERVE_LOW_ALERT_CODE` notice (`machinery.ts:1458`, `inputs.ts:1027-1039`).
- **Ledger effect:** `fuelConsumptionPosting` returns `fuel` debit / `inventory` credit for on-board machines (`machinery.ts:1368-1374`); the no-tank fallback credits `cash` (`scheduler/index.ts:2180-2184`). Ledger accounts `fuel` and `fuel_expense` both exist (`engine/ledger.ts:96-97`).
- **Exact authority symbols:** `machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#fuelConsumptionPosting`, `#deliveredFuelPriceCentsPerL`, `#COLD_WEAR_MULTIPLIER`, `#COLD_START_UPSET_PCT`, `machinery-system.ts:413-419`, `scheduler/index.ts#postWorkOrderCosts`.

## Findings touching this stage

- **D-04 (Medium):** burn cash is priced as `burnLitres × (dieselQuote + 15c) × (1 - bulkRate(burnLitres))`. The 15c/L delivery fee belongs to a delivered order, not to litres already in an on-board tank, and the tier function is being applied to burn volume. Because `deliveredFuelPriceCentsPerL` omits the `Math.max(120, …)` floor used by `fuelDeliveryCostCents`, a catalog base below 120 would also price burn below the published floor. Exact fix and regression scenarios in `findings-and-fixes.md`.

## Resolved since prior audit

Burn authority itself (litres, never caller quantity) is live and unchanged from
the prior audit's pass; only its *pricing* is open as D-04. Cold-weather authorities
`COLD_WEAR_MULTIPLIER` and `COLD_START_UPSET_PCT` were re-checked and are live in
`machinery-system.ts` and `scheduler/machine-capability.ts`.
