# Stage 6 — Operation: capacity, buffers and refuel

**Status: Partially functional (source-verified).** Tonnage is a real, persisted
inventory debit; diesel pricing/refuel/bulk tiers and the 5 L reserve are real.
The 400 kg "hopper" is a display figure (`hopperLoads`) and a factory-option
weight stamp — **not** a per-pass tonnage cap — and an empty tank pauses the order
rather than silently completing it.

## Lime tonnage and the 400 kg hopper

- `LIME_HOPPER_CAPACITY_KG = 400` and `LIME_PH_CEILING = PH_OPTIMAL_BAND.max`
  are exported from `src/farmbench/tools/registry-work-order-lime.ts`.
- `createLimeWorkOrder` computes
  `hopperLoads = max(1, ceil(requestedTons * 1000 / 400))` and echoes it plus
  `limeHopperCapacityKg: 400`, but the order only carries `tonsPerAcre` and
  `acres`. It does not split the pass into loads, cap tons per load, or refuse a
  pass above 400 kg.
- Settlement: `applyLimeWorkOrder` consumes `tons = tonsPerAcre × order.acres`
  from `t`-unit lime lots, posting `fertilizer` debit / `inventory` credit for the
  consumed value, and throws if the reserved inventory is short. Inventory
  quantity is an integer-lot sum with a `1e-7` tolerance; a requested rate is
  bounded `(0, 10] t/ac` and acres `(0, field.acres]`.
- No application above on-hand tonnes: booking checks
  `requestedTons + reservedTons > availableTons` → `INSUFFICIENT_INVENTORY`.
- So the filler/refill loop (`empty hopper queues a refill`) is **absent** — the
  hull is a `hopperLoads` count only (F02). For a 100-acre, 1.5 t/ac order the
  response shows 375 loads; to actually fill them the agent would run ~375
  separate `apply_lime` calls today, since nothing caps a single pass.

## Capacity, width and partial fields

- Order `areaRateAcH` comes from the catalog row's `working_width_m` (12.2 m) ×
  published work speed (6 kph fallback) × 0.8 efficiency; `planForZoneRequest`
  handles field geometry, zone scope and partial acreage. Zone commits are
  proportional (`zone-commit.ts#zoneFactor`), and `advanceWorkOrder` stops at the
  stored coverage boundary; completed progress is persisted on the order.
- The scheduler scales productive hours by `machineWorkRateFactor` for the power
  unit and, for `till`/`weed`, for the implement (not for `fertilize` — F05),
  and by operator fatigue/slip. Fuel and wear land on the working implement via
  `workingMachineId` when the spreader is the configured attachment.
- 0.5 h attach and 8 kph switch travel: `ATTACH_SWITCH_HOURS = 0.5`,
  `SWITCH_TRAVEL_KMH = 8`; `checkMachineConfigure` returns
  `switchHours`/`switchKm`, and activation debits `switchHoursPending` before
  field progress.

## Diesel, bulk and reserve

- `dieselQuoteCentsPerL` starts at the diesel catalog product base or
  `DIESEL_PRICE_CENTS_PER_L = 120`, applies supply shocks and macro coupling;
  `deliveredFuelPriceCentsPerL` / `fuelDeliveryCostCents` add
  `FUEL_DELIVERY_FEE_CENTS_PER_L = 15` and the bulk tier
  (`FUEL_BULK_DISCOUNT_TIERS`: 2% at ≥500 L, 5% at ≥1000 L, no stacking).
- `machineFuelBurnL(hours, rate, calibrationUplift, terrainUplift, qualityUplift)`
  computes the burn; `fuelBurnAgainstReserve` keeps
  `FUEL_TANK_RESERVE_L = 5` L and returns `dry` when the burn exceeds usable
  litres. When dry, the machinery pass pauses the order with reason
  'machine refuel — tank dry' (no wear/engine hours charged for that tick) and
  `applyFuelReserveNotices`/alerts name `refuel`.
- `refuel` refills a machine from the 2,000 L yard tank (`YARD_TANK_CAPACITY_L`)
  or the elevator pump at a premium; implements with `fuel_capacity_l: null` are
  refused `POWER_UNIT_REQUIRED` ("refuel its tractor power unit") — the spreader
  is an implement, so it has no tank of its own and the tractor is the fuel
  buffer.
- Empty hopper behaviour: absent (F02). Empty tank behaviour: order pauses with
  notice; not silent completion.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `apply_lime` (`tonsPerAcre`, `incorporationPlanned`, `zoneId`, `spreaderId`); `refuel`; `get_machinery_status` | source-verified |
| Reachable | inventory check at booking; diesel quote; yard tank present in opening state | source-verified |
| Executed | `createLimeWorkOrder` → `createOperationWorkOrder` → scheduler advance → `applyLimeWorkOrder` | source-verified |
| Effective | real `t`-unit lime debit; persisted pH; `fuelBurnAgainstReserve` dry pause | source-verified |
| Observable | `hopperLoads`, `limeHopperCapacityKg`, `expectedPhDelta`, `workingWidthM` in response; dry-tank pause + notices | source-verified |
| Settled | `fertilizer`/`inventory` ledger posting per completion; fuel posts through scheduler | source-verified |
| Repeatable | deterministic tonnage and burn math | source-verified |

## Findings

- **F02 (High):** `LIME_HOPPER_CAPACITY_KG` is never enforced as a cap; no
  refill/queue step exists. Fix: bound a single order to one hopper load (400 kg)
  or generate `hopperLoads` refill sub-steps; refuse a pass above capacity.
  Regression: a 2 t/ac × 100 ac order cannot consume 200 t in one pass.
- **F05 (Medium):** implement condition does not slow a `fertilize` pass.
