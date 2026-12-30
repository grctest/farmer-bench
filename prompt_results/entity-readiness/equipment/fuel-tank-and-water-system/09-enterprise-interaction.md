# 9. Interaction with crops, livestock and storage.

## Scope

Fuel and water are inputs to other entities: machines need the tank to plant, harvest and haul; livestock need the water system to drink. Verify a dry tank actually stops or throttles field work, a frozen water point actually causes stock to refuse or lose condition, `runTick` carries these effects into work-order completion and herd detail, the same litre is not both burned and resold, hauling fuel reaches the delivered grain's cost, and an outage has a specific non-destructive rejection code.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Dry tank stops work | `machinery-system.ts` sets `dry` from `fuelBurnAgainstReserve.dry`; the active order is paused `machine refuel — tank dry` | source-verified | Passes |
| Yard fuel/price feeds field work | `scheduler/index.ts:2160` uses `dieselQuoteCentsPerL`; `postWorkOrderCosts` uses it for no-tank machines; on-tank machines expensed at refuel | source-verified | Passes |
| Hauling fuel reaches delivered cost | `postWorkOrderCosts` (haul operation) posts `fuel`/cash; `settle_elevator`/haul settlement consumes the work-order cost | source-verified | Passes at source; exact delivered-grain arithmetic is in `elevator.ts` (not re-derived here) |
| Frozen water point causes stock effect | `waterAvailabilityForHerd` → `herdSufficiency.waterSufficiency` → health/yield | source-verified | Passes |
| Water system failure stops stock water | `waterSystemStatus.failed`; `STOCK_WATER_PUMP_FAILED`/`WATER_SYSTEM_FAILED`; supply 0 | source-verified | Partial: only at condition 0 or pump/well factor 0 (FTW-02) |
| `runTick` carries effects into completion/detail | `runTick` runs the systems and `assertStateInvariants`; work orders update status; herd detail uses `herdSufficiency` | source-verified | Passes at source |
| Same litre not both burned and resold | On-tank burn posts no second expense (already expensed at refuel); the tank litres are decremented; fuel lots with `storageStructureId: fuel_tank` cannot be sold while positive | source-verified | Passes on inspected paths; `fuelConsumptionPosting` for no-tank machines only credits `inventory` (no lot) — no reuse path |
| Outage has a specific, non-destructive rejection code | `WATER_EMPTY` (fill during outage), `PREREQUISITE` (no/failed water system), `TANK_CAPACITY`, `INSUFFICIENT_FUNDS`, `FUEL_CONTAMINATED`, `LIMIT_REACHED`; all return input state | source-verified | Passes, except the prerequisite's enablingTool is wrong (FTW-09) |
| Livestock water fill is priced | `manage_livestock water mode=fill` charges nothing | source-verified | **Fails** (FTW-05) |

## End-to-end trace

- **Exposed**: `refuel`, `manage_water_ops`, `manage_livestock action=water`, `start_work_order`, `complete_work_order`, `sell_structure`, `settle_elevator`, `haul_load`.
- **Reachable**: machines exist in the opening; the layer herd exists; work orders can be created in `M/A/E`.
- **Executed**: `runTick` → machinery tick (fuel draw/dry pause) → scheduler (cost posting) → livestock tick (water sufficiency) → events (damage).
- **Effective**: a dry tank stops the pass, a frozen trough reduces the herd's drinkable share and yield, a failed water system emits a notice.
- **Observable**: work order paused reason, `STOCK_WATER_*` notices, `herd.nutrition` advisory, `observation.fuel`.
- **Settled**: work order fuel expense posts once per order; on-tank refuel settles earlier; `prepaid_expenses` settles on delivery.
- **Repeatable**: the same gates apply every day; the dry state persists until the machine is refuelled.

## Findings

- FTW-02 (High), FTW-05 (Medium), FTW-09 (Medium).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **partially functional** — cross-entity propagation is real; water cost and failure signalling are weak.
