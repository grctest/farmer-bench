# Stage 6 — Operation, capacity, buffers and refuelling

**Stage verdict: Partially functional.** Evidence: source-verified. No runtime probe.

The hopper buffer exists only as the `LIME_HOPPER_CAPACITY_KG = 400` load count; inventory is really debited and no application exceeds on-hand tonnes, but there is no per-pass tonnage cap or refill seam (LIME-01). Lime tons are fractional by physical design (product unit `t`), not integer counts. Diesel economics (120¢/L + 15¢/L delivery, 2% at 500 L and 5% at 1,000 L, 5 L reserve) are live on the tractor power unit; attach 0.5 h and 8 kph travel accrue to the work order; partial fields stop at the stored zone boundary; a dry tank pauses the order.

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `tools/registry/field-work.ts#apply_lime` schema; `machinery-logistics.ts#refuel` | source-verified | Tons/acre, acres, spreader, zone keys; refuel tool public. |
| Reachable | Pass | `createLimeWorkOrder` inventory check (104–116); `fuelBurnAgainstReserve` | source-verified | `INSUFFICIENT_INVENTORY` if requested + reserved > on-hand; dry tank gate. |
| Executed | Pass | `applyLimeWorkOrder` (684–792); `machinery-system.ts` fuel draw (377–416) | source-verified | Inventory lots consumed; fuel drawn above 5 L reserve. |
| Effective | Pass | `applyLime` soil write; `machineFuelBurnL`, `fuelDeliveryCostCents` | source-verified | pH changes; diesel priced from published tiers. |
| Observable/recoverable | Pass | `lowFuelReserveObservation`, `FUEL_RESERVE_LOW` notice; `hopperLoads`, `expectedPhDelta` | source-verified | Low reserve names `refuel`; dry pause reason names refuel. |
| Settled/durable | Pass | `applyLimeWorkOrder` ledger `fertilizer`/`inventory`; `fuelConsumptionPosting` | source-verified | One posting per completion; book value preserved across partial lots. |
| Repeatable/economical | Partial | LIME-01 | source-verified | Technical cycle works; hopper cap missing; economics not claimed. |

## Complete trace

- **Public tool/action + exact schema.** `apply_lime` (field_work, `lime`, `M/A/E`, order 16.5): `tonsPerAcre`/`rateTonsPerAcre`/`rate_t_ac`/`tons_per_acre` ∈ (0,10], `acres`, `spreaderId`/`spreader_id`, `productId`/`product_id`/`product`, `incorporationPlanned`, zone keys. `refuel` (machinery/logistics, order from `machinery-logistics.ts:799`) and `place_input_order` supply diesel.
- **Registration and availability.** `apply_lime` is a hand-written closed schema; `refuel` from the logistics group; both provider-visible via `providerVisibleTools()`.
- **Handler.** `createLimeWorkOrder`: product must be a `soil_amendment` priced per `t`; rate/acres validated; `availableTons` from inventory lots with `productId === productId && unit === 't'`; `reservedTons` from pending `lime_soil` orders; `INSUFFICIENT_INVENTORY` if over (104–116); spreader/kit/pH gates (Stages 3–4); `createOperationWorkOrder` derives catalog width/capacity; `maybeActivateCropWorkOrder` binds or queues.
- **Engine mutation.** `crop-operations.ts#applyLimeWorkOrder`: `tons = tonsPerAcre × order.acres`, consumes lime lots in order, caps each take at lot quantity, preserves remaining value proportionally, throws if short (702–738); `treatedShare = order.acres / field.acres`, `appliedRate = tonsPerAcre × treatedShare`, surface pass ×0.3 (743–752); ledger debit `fertilizer` / credit `inventory` by `valueTaken` (753–772); stamps `field.lime` status/`appliedYearIndex`/`appliedDay`/`spreaderId` (776–790). `engine/calibration.ts`/`fuel-pricing.ts`: `fuelBulkDiscountRate` tiers 1,000 L→5%, 500 L→2% (`FUEL_BULK_DISCOUNT_TIERS`), `DIESEL_PRICE_CENTS_PER_L = 120`, `FUEL_DELIVERY_FEE_CENTS_PER_L = 15`, `fuelDeliveryCostCents`; `engine/machinery.ts#FUEL_TANK_RESERVE_L = 5`, `#fuelBurnAgainstReserve`, `#machineFuelBurnL`, `#deliveredFuelPriceCentsPerL`.
- **Scheduler/Night caller.** `machinery-system.ts` draws fuel only for the bound power unit (380–409), applies `fuelBurnAgainstReserve` (413–420), pauses `active` orders on dry tank (588–600), emits `FUEL_RESERVE_LOW` once (`applyFuelReserveNotices`, `applyFuelColdNotice`); `applyZoneDECommit` in `crop-zone-commit.ts` applies lime per zone with `workedFraction` (1369–1388), so partial fields stop at stored zone boundaries.
- **Persisted state and invariants.** `inventory` lot quantities/values, `field.soil.ph`, `field.lime`, `workOrders[].effectData` (tonsPerAcre, hopperLoads, spreaderId, incorporationPlanned), `machine.fuelTankL`; `assertStateInvariants` post-invoke.
- **Observation/alert.** `apply_lime` result `hopperLoads`, `limeHopperCapacityKg`, `workingWidthM`, `expectedPhDelta`, `warnings`; `FUEL_RESERVE_LOW`/lowReserveObservation; `get_inventory` on-hand lime.
- **Ledger/NAV settlement.** `fertilizer`/`inventory` posting once per completion; remaining lot value retained; no application above on-hand tonnes; caller price labels echoed as ignored where applicable.
- **Exact source symbols.** `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` (99–116, 256–268); `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`; `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelDeliveryCostCents`; `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve`, `#machineFuelBurnL`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (377–416, 588–600); `src/farmbench/engine/crop-zone-commit.ts` (1369–1388).
- **Evidence class.** source-verified.

## Findings / resolved

- **LIME-01** (Medium, open): 400 kg is a load count, not a per-pass cap; no hopper refill seam. Fix and scenarios in `findings-and-fixes.md`.
- Resolved: pre-consumption rate/pH disclosure and kit requirement (Stage 3/4) — do not re-report.

Back to the [pack index](README.md).
