# Stages 1-3: identity/acquisition, work compatibility, field conditions

Entity `row_hoe`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 1 - Identity, catalog and discovery

Catalog row: `weeder`, T1, tractor mount, 75 hp required, 6.1 m, capability `weed`,
400,000c new / 210,000c used / 9,000c/month lease, lead 0
(source-verified: `src/farmbench/catalog/data/equipment.json:689-715`).
It is a distinct row from `mechanical_weeder` (6.1 m, 75 hp, 900,000c,
`equipment.json:662-688`), not an alias. `weed` is a published operation
(`src/farmbench/catalog/equipment.ts:8-30`); duplicate ids are rejected (`:198-204`).
`get_machinery_status` publishes the catalog row (`src/farmbench/tools/registry/machinery.ts:667-684`).

| Claim | Evidence | Class |
|---|---|---|
| Literals: weeder T1, 75 hp, 6.1 m, weed, 400,000/210,000/9,000, lead 0 | equipment.json:689-715 | source-verified |
| Distinct from mechanical_weeder | equipment.json:662-688 | source-verified |
| `weed` operation | catalog/equipment.ts:20 (list 8-30) | source-verified |
| Duplicate-id guard | catalog/equipment.ts:198-204 | source-verified |

Stage result: **fully functional**.

## Stage 2 - Acquisition: cash, lease, used condition

`buy_machine` charges 400,000c, records a unique engine-issued id, and refuses a second
unit of the same equipment (`src/farmbench/tools/registry/machinery.ts:895-957`).
Used units mint at condition 58 / 2,000 h with lead 0 (`:857-882,1154-1156`;
`src/farmbench/engine/machinery.ts:639`). `lease_machine` debits 9,000c month 1 through
`leaseMachineCostCents` and schedules months 2-12 (`registry/machinery.ts:1688-1824`).
Used condition lowers `machineWorkRateFactor` and raises `breakdownHazard`
(`machinery.ts:374-381`, `:317-327`).

| Claim | Evidence | Class |
|---|---|---|
| 400,000c debit + unique id + duplicate refusal | registry/machinery.ts:895-957,1235-1255 | source-verified |
| Used mint 58 / 2000 h | registry/machinery.ts:1154-1156 | source-verified |
| Lease 9,000c + schedule | registry/machinery.ts:1714-1824 | source-verified |
| Used condition affects rate/hazard | machinery.ts:317-327,374-381 | source-verified |

Stage result: **fully functional**.

## Stage 3 - Work enabled and compatibility

`weed` is treated as a mounted operation: it needs an implement on a tractor with enough
horsepower (`src/farmbench/engine/scheduler/machine-capability.ts:558-586`); a bare
tractor is refused `IMPLEMENT_INCOMPATIBLE`. Attach time is 0.5 h and switch travel 8 kph
(`src/farmbench/engine/machinery.ts:761,766,942-957`), charged to a live order
(`machinery-configure.ts:598-653`). The tool that actually does the work is resolved from
persisted bindings, not a caller label (`src/farmbench/engine/application-constraints.ts:988-1022`).

| Claim | Evidence | Class |
|---|---|---|
| Mounted implement required | machine-capability.ts:558-586 | source-verified |
| 0.5 h / 8 kph switch | machinery.ts:761,766,942-957 | source-verified |
| Implement resolved from fleet state | application-constraints.ts:997-1021 | source-verified |

Capacity following width/speed/`machineWorkRateFactor` is derived by
`createOperationWorkOrder` from the implement catalog row
(`src/farmbench/tools/registry-work-orders.ts`, cited in `lat.md/machinery-labor.md:125`);
not exercised here. Stage result: **fully functional**.

## Stage 4 - Best/worst field conditions

`weatherWearMultiplier` applies x2.5 mud, x1.6 frozen, x1.5 forced
(`src/farmbench/engine/machinery.ts:173-216`); `machineGrounded` is condition < 40
(`:636,705-707`); `machineWorkRateFactor` is 1 at >= 70, 0.8-0.9 at 40-69, 0 below
(`:374-381`). Cold-season wear factor is `COLD_WEAR_MULTIPLIER` (4) vs 0.5 in season
(`src/farmbench/engine/machinery-system.ts:449-451`).

| Claim | Evidence | Class |
|---|---|---|
| Weather multipliers | machinery.ts:204-215 | source-verified |
| Grounding / rate | machinery.ts:374-381,705-707 | source-verified |
| Cold-season factor | machinery-system.ts:449-451 | source-verified |

**Gap (RH-04)** cold-wear drift. Stage result: **mostly functional**.
