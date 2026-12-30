# Stage 2 — Work enabled and compatibility

**Status: partial (bind/surface pass; capacity gate and unbinding fail).**
Evidence class: `source-verified`.

## Tool surface

`manage_dairy` (`src/farmbench/tools/registry/animal-care.ts:1970`) is the only
bulk-tank control surface: `bind_tank`, `cool_tank`, `service_cooler`,
`treat_mastitis`, `clean_spill`, `repair_fire`, `get_dairy_status`.
It is `domain: 'livestock'`, `phase: 'M/A/E'`, one registry entry, schema
admitting `action`/`verb`, `herdId`/`herd_id`, `machineId`/`machine_id`,
`tankTempC`.

`bind_tank` (`animal-care.ts:2013`) requires the machine to exist in
`state.machinery.machines` with `equipmentId === 'bulk_tank'` and to pass
`bulkTankServiceable` (delivered, not out of service, not grounded, not laid up).
It writes only `herd.tankMachineId`. There is no compatibility check binding
tank to a herd beyond "a dairy herd exists"; that is acceptable for this asset.

`checkMachineConfigure` (`src/farmbench/engine/machinery.ts:894`) is the
implement/header binding gate and is **not** part of the bulk-tank path: the
tank has no attachment, header or work-order operation. The prompt's "binds the
tank to a herd and a milking source" is satisfied by `bind_tank` (herd) plus the
herd's `milkingParlorMachineId` (milking source), not by `checkMachineConfigure`.

## Capacity

`bulkTankOccupancyLitres` (`src/farmbench/engine/dairy-operations.ts:477`)
derives occupancy from unsold `milk` inventory lots plus each dairy herd's
`productUnits`, converted pounds → litres through `MILK_KG_PER_L` (1.03).
It is shared by the collect gate and persisted herd state (`bulkTankUsedL`).
The tank's catalog `milk_capacity_l` is copied onto the machine at acquisition
(`milkCapacityL`) and read by the collect gate (`registry-livestock.ts:1565`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | One `manage_dairy` entry admitting all handler actions/aliases. |
| Reachable | Pass | Requires a delivered serviceable tank; failure is explicit (`COOLER_UNAVAILABLE`). |
| Executed | Pass | `bind_tank` persists `tankMachineId`; `cool_tank`/`service_cooler` debit cash and write herd seam. |
| Effective | Partial | Binding drives real cooling (`coolerForHerdWithTank`); capacity gate is weak (F-TANK-02). |
| Observable | Partial | `get_dairy_status` returns temp, cooler, dump share, bound id; no fill/headroom (F-TANK-06). |
| Recoverable | Fail | No unbind action; `sell_machine` sends the agent to `manage_dairy` for a non-existent unbind (F-TANK-04). |
| Settled | Pass | Paid actions post one integer-cent ledger entry. |

## Key code paths

- `bulkTankServiceable` (`dairy-operations.ts:514`) gates binding/collect.
- Collect gate `registry-livestock.ts:1490` → `COOLER_UNAVAILABLE` on a
  bound-but-unserviceable tank; `15xx` → `TANK_FULL` only when pre-collect
  occupancy already exceeds capacity.
- `registry-livestock.ts:1550-1590` compares `usedL` to `tank.milkCapacityL`
  before drawing from the herd bucket (the draw moves bucket → inventory; total
  occupancy is unchanged), so the gate cannot see an over-capacity projection.

## Findings

- **F-TANK-02 (Medium):** tank capacity is not enforced at production. Daily
  milk accrues into `herd.productUnits` with no capacity check; the only clamp
  is `Math.min(heldUnits, milkLitresToUnits(tankCapacityL))` in
  `finalizeHerdTick` (`src/farmbench/engine/livestock-tick.ts:588-594`), which
  silently discards the excess with no notice, no `TANK_FULL` code and no ledger
  loss. `TANK_FULL` is effectively unreachable with a single bound herd.
- **F-TANK-04 (Medium):** `bind_tank` writes `tankMachineId` but nothing clears
  it (no unbind action); `sell_machine` refuses a herd-referenced tank with
  `enablingTool: 'manage_dairy'`, which has no unbind action.
- **F-TANK-06 (Medium):** `buildObservation` publishes `tankTempC` and dump
  share per dairy herd but not fill/headroom; fill exists only through the
  stale `herd.bulkTankUsedL` snapshot in `get_machinery_status`.
