# 11. Failure modes and recovery.

## Scope

Distinct failures: below the 5 L reserve, an overpriced elevator fill, an unclaimed next-morning delivery, frozen stock water, a flooded pump, a double delivery claim, a double sale. Verify each has a specific non-destructive rejection code and a recovery path. Verify `assertStateInvariants` conserves litres, prevents a delivery from posting cash twice, and prevents a disposed utility from still supplying fuel/water; a rejected operation must leave levels, cash and inventory unchanged.

## Evidence matrix

| Failure | Code / guard | Source | Recovery | Result |
|---|---|---|---|---|
| Below 5 L reserve | `dry` pause + `FUEL_RESERVE_LOW` alert; burn clamped at 5 L | `fuelBurnAgainstReserve`, `lowFuelReserveObservation` | `refuel` from yard/pump | Passes: a caller cannot consume the reserve |
| Overpriced elevator fill (+20c) | `source='pump'` price = quote+20 | `refuel` | use yard delivery (bulk tiers) | Passes; the premium is disclosed in observation |
| Unclaimed next-morning delivery | `fuel_delivery` scheduled with `dueDay`; delivered in the next morning phase | `scheduleFuelDelivery`, `deliverDueFuel` | tick to morning | Passes |
| Day-365 delivery | `LIMIT_REACHED` (would land in year 2) | `deliveryOutsideHorizon` | order earlier | Passes |
| Frozen stock water | `STOCK_WATER_FROZEN` notice; `WATER_EMPTY` on fill | `waterSystemStatus`, `stockWaterOutage` | heater / thaw / trough round (`manage_water_ops`) | Passes at source; thaw/heater does not clear a stale frozen check (FTW-08) |
| Flooded pump | pump infra `failed` → `STOCK_WATER_PUMP_FAILED`; `protect_flood_assets` pre-emptive | `infrastructureKindFactor`, `applyFloodAssetExposure` | `repair_infrastructure_asset`, or protect before the night | Passes for infra pump; the `water_system` structure is not failed until 0 (FTW-02) |
| Double delivery claim | `deliverDueFuel` removes the item and skips an existing `inventoryLotId` | `machinery-system.ts:1198` | automatic | Passes |
| Double sale | Asset removed from `state.structures`; second call = `UNKNOWN_STRUCTURE` | `sell_structure` | none needed | Passes |
| Disposed utility must not supply | After sale, `waterSystemStatus` supply = 0 (structure absent); yard refuel still delivers to a missing tank | `water-operations.ts`, `orderYardFuel` | none | **Fails for fuel** — FTW-01 |
| Invariants conserve litres / capacity | `assertStorageAssignments` checks lot units/capacity and missing storage; `assertStructures` checks ids/values | `invariants.ts` | fail-fast | Passes at the cost of crashing when the tank is missing (FTW-01) |
| Rejected op leaves state unchanged | Early returns pass `state` through; dispatcher post-invoke invariant proves structure | handlers; `dispatcher.ts:1660` | retry | Passes on inspected paths |
| Ledger post once | `postLedgerEntry` balanced; `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` for leaks/repairs; `prepaid_expenses` settling once | `ledger.ts` | retry | Passes |

## End-to-end trace

- **Exposed**: `refuel`, `manage_water_ops`, `manage_livestock water`, `protect_flood_assets`, `repair_structure`, `repair_infrastructure_asset`, `sell_structure`.
- **Reachable**: all `M/A/E` (status `*`); flood protection requires a window or payment; water actions require a herd.
- **Executed**: each rejection returns `{ state, code, data }` before mutation; post-invoke `assertStateInvariants` runs in the dispatcher.
- **Effective**: refuses and returns state unchanged; recovery paths exist (heater/thaw, repair, re-list).
- **Observable**: codes are specific and include `enablingTool` hints on most paths; the water prerequisite hint is wrong (FTW-09).
- **Settled**: no partial cash/inventory on rejection; once-keyed leak/repair postings.
- **Repeatable**: all failure gates re-apply every tick/phase.

## Findings

- FTW-01 (Critical), FTW-02 (High), FTW-03 (High), FTW-08 (Medium), FTW-09 (Medium), FTW-10 (Low).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **partially functional** — codes/recovery exist; the missing-tank path violates the disposed-utility invariant.
