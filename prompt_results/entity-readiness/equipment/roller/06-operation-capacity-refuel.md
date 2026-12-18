# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict: Fully functional**
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher success is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). The roller carries no seed/grain buffer; the consumable is diesel drawn from the tractor's tank.

## Requirement
120 c/L + 15 c delivery, 2% at 500 L / 5% at 1000 L, 5 L reserve enforced before an order starts; work-rate from service hours and condition drives ac/h and engine hours; partial fields stop at capacity; dry tank queues refuel rather than silently completing.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Diesel 120 c/L | Pass | `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L=120` (22) | Fallback quote basis. |
| Delivery 15 c/L | Pass | `fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L=15` (24) | Added to base in `fuelDeliveryCostCents` (52-54). |
| Bulk 2%/5% | Pass | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (16-19), `#fuelBulkDiscountRate` (27-35) | 1000 L→5%, 500 L→2%, no stacking. |
| 5 L reserve before start | Pass | `machinery.ts#FUEL_TANK_RESERVE_L=5` (1400), `#fuelBurnAgainstReserve` (1493-1510), `machine-capability.ts:292-316` | `usable = tank - 5`; burn beyond usable stalls the order; capability verdict refuels/refuses at reserve. |
| Work-rate drives hours/ac | Pass | `machinery.ts#machineWorkRateFactor`, `#machineHoursUntilService`, `registry-work-orders.ts:616-707` | Condition band + service countdown feed progress; capacity from catalog width/speed; partial fields stop at stored capacity boundary. |
| Dry tank queues refuel | Pass | `machinery-system.ts:511-516,588-599`, `observe-views.ts:4932` | Dry draw pauses the order with reason `machine refuel — tank dry`; observation says "call refuel, then activate_work_order with machine_id and operator to resume". |
| Live pricing callers | Pass | `tools/registry/storage.ts#fuelDeliveryCostCents` (680), `machinery-logistics.ts` (1013,1263,1364), `power-system.ts:375`, `automation-effects.ts:879` | Delivered-fuel tools post the computed amount; not inert constants. |

## Complete trace
- **Public tool/action + schema:** `refuel` / delivered-diesel tools in `machinery-logistics.ts` and `storage.ts`; `activate_work_order` to resume a paused order; `get_machinery_status` exposes `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `fuelReserveL`.
- **Registration / availability predicate:** refuel tools phase M/A/E; reserve gate in `machineCapabilityVerdict`.
- **Handler:** refuel computes `fuelDeliveryCostCents(shortfall, dieselCentsPerL)` and stamps `fuelTankL`, `winterDiesel`, `coldStartRiskPct`; machinery-system draws fuel on progress.
- **Engine mutation:** `fuelTankL`, `engineHours`, `condition` (via wear), work-order pause/resume.
- **Scheduler/Night caller:** `machineFuelBurnL` from machinery-system pass (404-408) with terrain/fuel-quality uplifts; dry/frozen/grounded pauses at 531-601.
- **Persisted state / invariants:** machine fuel and hours, work-order status/pause reason; invariants post-invoke and at tick boundaries.
- **Observation / alert:** `lowFuelReserve` status, `observe-views.ts:4932` refuel instruction, fuel-reserve notices (`applyFuelReserveNotices`, machinery-system.ts:668).
- **Ledger / NAV settlement:** fuel delivery posts `fuel debit / cash credit`; no seed/grain buffer on the roller.
- **Exact source symbols:** `engine/machinery.ts#machineFuelBurnL`, `#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve`, `#defaultFuelCapacityL`; `engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`; `engine/machinery-system.ts#createMachinerySystem`.

## Resolved since prior audit
No open prior finding maps here; fuel math was source-wired in the historical report and remains so.

## Findings
None at this stage.

Back to the [pack index](README.md).
