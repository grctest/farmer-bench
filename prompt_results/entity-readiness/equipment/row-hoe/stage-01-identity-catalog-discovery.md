# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Catalog entry | `src/farmbench/catalog/data/equipment.json:690-715` — one `row_hoe`: "Row hoe", kind `weeder`, T1, tractor mount, 75 hp, 6.1 m, `acres_per_hour` null, purchase 400000, used 210000, lease 9000, `capabilities: ["weed"]`, lead 0. |
| Loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `weeder` kind at `equipment.ts:47`. |
| Operation | `#EQUIPMENT_OPERATIONS` includes `weed` (`equipment.ts:13`). |
| Distinct from weeder | Separate `mechanical_weeder` row (900,000¢); tool resolution reads the owned `equipmentId` (`application-constraints.ts#weedToolForOrder`, `:997-1030`). |
| Exposed surface | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; generic `start_work_order` (`registry/scheduler.ts:340`). |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` / `#providerVisibleTools`; no placeholder. |
| Persisted state | Ids from `nextMachineId`; caller ids echoed in `ignoredArgs`. |
| Observation | `get_machinery_status` catalog row. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

One row with the expected literals, a distinct id and price from the weeder, and
a live `weed` operation. The tool ladder resolves `row_hoe` to the hoe branch
(`equipmentId.includes('hoe') && !includes('weeder')`), so it is not an alias.

## Gaps

None.
