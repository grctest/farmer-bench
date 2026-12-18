# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional** (all seven named failures have specific non-destructive codes and a recovery tool; the one structural invariant gap is FS-FUEL-INVARIANT, Low).

## Public tool / action and schema

`refuel` (`source:'pump'|'yard'`), `manage_water_ops` (`trough`/`heater`/`frost`/`status`), `repair_structure`, `repair_infrastructure_asset`, `protect_assets`, `sell_structure`/`build_structure`, `borrow_operating_line`. All provider-visible via `src/farmbench/tools/registry.ts#providerVisibleTools`/`#availableToolsForState`.

## Handler → engine mutation → persisted state

| Failure | Specific code | Recovery | Non-destructive evidence |
|---|---|---|---|
| Below 5 L reserve | `FUEL_RESERVE_LOW` / `FUEL_EMPTY` | `refuel` in bulk | `#fuelBurnAgainstReserve` clamps; `machine-capability.ts#machineCapabilityVerdict` refuses binding; refusal returns original `state` |
| Overpriced elevator fill | `INSUFFICIENT_FUNDS` with `requiredCents`, premium shown in observation | `refuel source:'yard'` in bulk, `borrow_operating_line` | `machinery-logistics.ts#refuel` pump branch returns original `state` |
| Unclaimed next-morning delivery | `LIMIT_REACHED` on day 365; otherwise `delivery` with `dueDay`/`dueYearIndex` | place before day 365 | `#orderYardFuel` horizon check returns original `state`; `#deliverDueFuel` idempotent by lot id |
| Frozen stock water | `STOCK_WATER_FROZEN` (ice-breaking charged only if funds) | `manage_water_ops heater`, `manage_livestock thaw` | `#checkStockWater` always publishes the freeze even on a cashless round |
| Flooded pump/tank | `STOCK_WATER_PUMP_FAILED`, storm write-down | `protect_assets`, `repair_infrastructure_asset`, `repair_structure` | `waterSystemStatus` returns `supplyL = 0` on pump failure; damage path writes condition once per event |
| Double delivery claim | refused by `#deliverDueFuel` lot-id check; no second `inventory`/`prepaid_expenses` posting | n/a | handler-local guard, once-keyed ledger |
| Double sale | `UNKNOWN_STRUCTURE` (row removed), `PRECONDITION_FAILED` if in use | re-list/build replacement | `structures.ts#sell_structure` removes the row and checks `structureInUse`/`lienSaleGuard` |

- `src/farmbench/engine/ledger.ts#hasLedgerOnceKey`/`#postOnceKeyedLedgerEntry` and `#postLedgerEntry` guarantee balanced, once-keyed postings; `src/farmbench/engine/fuel-pricing.ts#postFuelTankLeakCostOnce` keys leak cost by tank/year/day.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` checks id uniqueness, finite values and storage references; it does **not** assert fuel-litre conservation or a disposed-utility guard (FS-FUEL-INVARIANT, Low), so those guarantees are handler-local rather than boundary-level. The dispatcher runs `#assertStateInvariants` on post-invoke state (`src/farmbench/runner/dispatcher.ts` ~1620), and `src/farmbench/engine/tick.ts#runTick` runs it after each tick.

## Scheduler / Night caller

`src/farmbench/engine/machinery-system.ts#deliverDueFuel` (morning), `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` (night freeze), `src/farmbench/engine/events.ts` (storm/flood), `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (wear).

## Observation / alert / ledger / NAV

Each refusal names an `enablingTool`; notices dedupe by `uniqueNoticeId`; water/fuel failure codes are surfaced through `checkStockWater` result, `buildObservation.fuel` and herd notices. Rejected operations leave levels, cash and inventory unchanged (handlers return the original `state` reference).

## Exact source symbol

`src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` · `src/farmbench/tools/registry/machinery-logistics.ts#refuel`/`#orderYardFuel`/`#scheduleFuelDelivery` · `src/farmbench/engine/water-operations.ts#checkStockWater`/`#waterSystemStatus` · `src/farmbench/engine/machinery-system.ts#deliverDueFuel` · `src/farmbench/tools/registry/structures.ts#structureInUse` · `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Seven distinct failures have specific non-destructive codes | source-verified | codes and early returns above | Pass |
| Recovery paths exist and are reachable | source-verified | enablingTool hints and tools above | Pass |
| No delivery posts cash twice | source-verified | `#deliverDueFuel` + once-keys | Pass |
| Disposed utility cannot still supply fuel/water | source-verified | row removal + `structureInUse` | Pass |
| Invariant boundary conserves litres / guards disposal | source-verified | `assertStateInvariants` lacks those checks | Partial — FS-FUEL-INVARIANT (Low) |

Back to the [pack index](README.md).
