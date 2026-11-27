# Stage 5 — Operation, capacity, buffers and refuelling

This stage asks whether the truck burns from its own tank, whether two trucks can both refuel without overdrafting the yard, and whether diesel pricing and the shared elevator queue behave as advertised.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| `refuel` draws from yard diesel lots with next-morning delivery for shortfall, capped by 2,000 L yard tank | source-verified | `tools/registry/machinery-logistics.ts:182-472`, `:336-357`, `:624-629`; `engine/machinery.ts:813 YARD_TANK_CAPACITY_L=2000` | Effective | Pass |
| 5 L reserve reported and enforced as usable floor | source-verified | `machinery.ts:819`, `:895-900`, `:909-923`; `machinery-logistics.ts:324-327`, `:458-465` | Effective | Pass |
| Two concurrent trucks can both refuel; second draw sees reduced `yardStock` | source-verified | `machinery-logistics.ts:338-342` (`yardDieselLitres` recomputed from post-state inventory each call) | Executed | Pass (sequential calls) |
| Diesel 120¢/L + 15¢/L delivery, 2% ≥500 L, 5% ≥1,000 L, elevator pump +20¢/L | source-verified | `engine/fuel-pricing.ts:4-12`, `:15-23`, `:30-42`; `machinery.ts:816`; `machinery-logistics.ts:217-225`, `:263` | Effective | Pass |
| Engine fuel draw uses distance rate 0.35 L/km | source-verified | `equipment.json:286`; no consumer; `machinery-system.ts:83-90`, `:378-398` | Effective | **Fail (F-SGT-02)** |
| Queue wait is a real time/idle cost | source-verified | `elevator.ts:43 TRUCK_QUEUE_IDLE_CENTS_PER_HOUR=4500`, `:87-99`, `:139-163`; `logistics.ts:712-716` | Effective | Pass |
| Adding the second truck does not merely re-order the same queue | source-verified | `logistics.ts:112-124`, `:376-401`, `:444`, `:888`, `:1067` | Effective | **Fail (F-SGT-03)** |
| Scheduler truck-slot capacity rises with the second delivered truck | source-verified | `capacity.ts:53-68`, `:94-105`; `scheduler/index.ts:684-738` | Executed | Pass |

## Full trace

**Public tool / action and exact schema.** `refuel` (`machinery`, `action: refuel`, `phase: M/A/E`) at `machinery-logistics.ts:182-472`; schema keys (`input-schema-fallbacks.json#tools.refuel`) include `machineId`/`machine_id`, `litres`, `source` (`yard`/`pump`), `grade` (`summer`/`winter`). With no `machineId`, it becomes a yard-tank restock order (`orderYardFuel`, `:226-229`, `:600-670`). `schedule_delivery` (`logistics`, `phase: M/A/E`) books receiving capacity (`logistics.ts:856-940`). `get_elevator_matrix` (`logistics.ts:...`) reports queue/idle/throughput per buyer. `haul_load` creates and activates the haul order (stage 2).

**Registration / availability predicate.** Single registration each. `refuel` is dry-run wrapped (machinery domain); `logistics` tools are not. No availability predicate; cash/capacity checked in handler.

**Handler.** `refuel.invoke`: validates litres (safe positive integer), source and grade; computes one `dieselQuoteCentsPerL` from catalog product + supply shocks + macro coupling; for `pump`, charges `quote + 20¢/L`, posts fuel/cash ledger, sets `winterDiesel`; for `yard`, computes `yardStock`, `fromYard = min(fill, yardStock)`, `shortfall`, schedules `scheduleFuelDelivery` for the shortfall with delivery fee/discount, consumes diesel inventory FIFO, posts `fuel_expense`/`inventory` ledger for consumed value, updates only the addressed machine's tank. Yard capacity guard: `yardAfter + pendingIncoming + shortfall > 2000` → `TANK_CAPACITY`.

**Engine mutation.** `MachineState.fuelTankL`, `fuelCapacityL`, `winterDiesel`; `state.inventory` diesel lots consumed; `state.scheduled` delivery item appended; ledger entries posted. Engine burn at `machinery-system.ts:192-202`, `:253-258` uses `fuelRateLPerHour` (truck fallback 10 L/h) and `fuelBurnAgainstReserve`, so tank draw and cash cost agree with each other but not with the catalog's per-km rate.

**Scheduler / Night caller.** `deliverDueFuel` at night (`machinery-system.ts:154`); scheduler fuel cost posting via `workOrderFuelBurnL` (`scheduler/index.ts:1566-1585`); capacity derivation at `capacity.ts:80-110`.

**Persisted state + invariants.** Machine fuel fields and scheduled delivery items are persisted; `invariants.ts` checks scheduled-item shapes and non-negative machine money fields; fuel litres validated as safe integers in the refuel handler.

**Observation / alert.** `get_machinery_status` reports `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `setupHint`, `freezing`, `coldStartRiskPct` (`machinery.ts:260-282`); `observe-alerts.ts:585-589` and `:1523` name `refuel`/`generator_refuel` for low reserve.

**Ledger / NAV settlement.** Pump: `fuel_expense`/`cash`. Yard: `fuel_expense`/`inventory` for consumed value plus delivery cost; `postLedgerEntry` recomputes cash. NAV sees fuel only as consumed cash, not as a machine asset.

## Gate assessment

- **Exposed / Reachable / Executed — pass.** Schemas admit the arguments; handlers mutate state; sequential refuels are bounded by real yard stock.
- **Effective — partial.** Pricing, reserve, bulk tiers and queue wait are real; the distance fuel rate is dead and the receiving queue is shared (F-SGT-02, F-SGT-03).
- **Observable and recoverable — pass.** `TANK_FULL`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS`, `SLOT_FULL`, `DELIVERY_DEFERRED` with actionable data.
- **Settled and durable — pass.** Ledger and persisted inventory/tank state survive ticks.
- **Repeatable and economical — partial.** Repeated refuels work; the economics of a second truck's fuel are mispriced.

Evidence class: **source-verified**; runtime **not re-probed**.
