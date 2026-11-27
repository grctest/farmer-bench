# Stage 5 — Operation, capacity, buffers and refuelling

**Stage verdict:** Functional. The loader burns 5 L/h from a 70 L tank; refuel draws the 2,000 L yard tank with a 5 L reserve and state-derived pricing; a dry tank pauses bound work with an actionable `refuel` path. Caveat `SL-010` (fuel is gated after progress rather than pre-flight). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| 5 L/h × 70 L tank, 5 L reserve | `catalog/data/equipment.json:420,434`; `engine/machinery.ts#machineFuelBurnL:971-995`, `#defaultFuelCapacityL:953-968` (`loader: 70`), `#FUEL_TANK_RESERVE_L` (imported at `machinery-logistics.ts:22`), `#lowFuelReserveObservation:889+` | source-verified | Effective | Pass |
| `refuel` draws 2000 L yard tank, integer litres, winter grade | `tools/registry/machinery-logistics.ts#refuelToolEntry:182-472` (integer check `:195-197`, source `:198-213`, yard draw `:336-417`); `engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#refuelTank:317-324` | source-verified | Executed | Pass — litres validated `Number.isSafeInteger`; no caller price argument |
| Diesel quote: 120¢/L base + 15¢/L delivery, bulk 2% @500 / 5% @1000, elevator +20¢/L | `engine/fuel-pricing.ts:4-12,15-42`; `engine/machinery.ts#dieselQuoteCentsPerL:843-874`, `#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (imported at `machinery-logistics.ts:21`) | source-verified | Effective | Pass with drift — shipped catalog base is 118¢/L (`catalog/data/products/fuel.json:9`); 120 is the fallback (`SL-012`) |
| Fuel outage gates job with actionable refuel path | `engine/machinery-system.ts:253-258` (`dry` set), `:276-288` (`pauseWorkOrder(..., 'machine refuel — tank dry')`); `observe-alerts.ts` `FUEL_RESERVE_LOW` → `refuel` | source-verified | Observable / Recoverable | Pass (post-progress; `SL-010`) |
| Price not caller-controlled; cents and litres integer | `refuel` handler uses `dieselQuoteCentsPerL` from catalog/state (`:217-225`); no price arg; `fuelDeliveryCostCents` requires safe-integer litres (`fuel-pricing.ts:34-41`) | source-verified | Effective | Pass |
| Capacity resources include the loader | `engine/scheduler/capacity.ts#capacityResourcesForState:...` filters `machineDelivered && !machineGrounded` (`:65,91`) | source-verified | Reachable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `refuel` (`domain: machinery`, `action: refuel`, `phase: M/A/E`, generated schema admits `machineId`/`machine_id`, `litres`, `source`, `grade` — `input-schema-fallbacks.json#refuel`); `get_machinery_status` (fuel fields `machinery.ts:260-275`); `get_action_capacity` (`registry/scheduler.ts:170`). Validation `runner/tool-validation.ts#validateToolArgs`; aliases `registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** `refuelToolEntry` spread at `tools/registry/machinery.ts:841`; one entry (`registry.ts:380-441`); no machinery-specific `available` predicate; `dry_run` wrapping applies to the `machinery` domain (`tool-domains.md#Dry run`, `registry.ts:385-397`).
- **Handler:** `refuel` validates litres/source/grade (`:194-213`), quotes diesel from catalog + shocks + market (`:217-225`), yard route consumes FIFO diesel lots (`:336-417`) or schedules next-morning delivery (`#scheduleFuelDelivery:531-610`), pump route posts cash directly (`:261-335`).
- **Engine mutation:** `machine.fuelTankL`, `machine.fuelCapacityL`, `machine.winterDiesel`, `state.inventory` diesel lots, `state.scheduled` fuel delivery, ledger postings `fuel_expense`/`inventory` or `prepaid_expenses`/`cash`; `finance.cashCents` follows the ledger.
- **Scheduler / Night caller:** `deliverDueFuel` at machinery-system.ts:154; `workOrderFuelBurnL` at `:432-455` and `scheduler/index.ts:1566-1585`; dry/low flags at `:253-258`; `applyFuelReserveNotices` at `:300,923-952`; `applyFuelColdNotice` at `:299`.
- **Persisted state + invariants:** safe-integer/positive litres and cents, non-negative inventory quantities; `assertStateInvariants` hub checks storage occupancy and money bounds (`invariants.ts:370-436,896-906`).
- **Observation / alert:** `usableL`, `lowFuelReserve`, `setupHint` in status (`:265-275`); `FUEL_RESERVE_LOW` alert enabling `refuel`; `FUEL_GELLING_RISK` notice (`machinery-system.ts:905-915`).
- **Ledger / NAV settlement:** yard diesel draws book value out of `inventory` into `fuel_expense`; delivery books `prepaid_expenses` and cash; bulk discount computed by `fuelBulkDiscountRate` (`fuel-pricing.ts:15-23`) once at order time.
- **Callers / rollback / duplicates / units:** helper callers verified: `refuelTank` in handler; `fuelDeliveryCostCents` in `scheduleFuelDelivery` and `orderYardFuel`; `dieselQuoteCentsPerL` in refuel only for machinery (shared with input order path). Rejections `TANK_FULL`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS`, `UNKNOWN_ID` return unchanged state.

## Finding references

- `SL-010` (Medium) — fuel outage pauses after progress; no pre-flight refusal.
- `SL-012` (Low) — 118¢/L catalog base vs 120¢/L published fallback.
