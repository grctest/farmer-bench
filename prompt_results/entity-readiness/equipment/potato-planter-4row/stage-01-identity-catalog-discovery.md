# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Catalog entry | `src/farmbench/catalog/data/equipment.json:837-862` — one `potato_planter_4row`: "Potato planter (4-row)", kind `planter`, T2, tractor mount, 150 hp required, 3 m, 3 ac/h, purchase 2600000, used 1365000, lease 58500, `capabilities: ["plant"]`, `crop_scope: ["potato"]`, lead 28. |
| Loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `planter` kind at `equipment.ts:41`. |
| Operation | `plant` is in `#EQUIPMENT_OPERATIONS` (`equipment.ts:10`). |
| Alias check | The row is a distinct id from `planter_8row`/`planter_16row`; the zoned stand parity authority is `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (`:594-616`). |
| Exposed surface | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; planting via `plant_field` / `start_work_order`. |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` / `#providerVisibleTools`; no placeholder. |
| Lead observability | `get_machinery_status` `equipmentCatalog[].leadTimeDays` = 28. |
| Persisted state | Ids from `nextMachineId`; caller ids echoed. |
| Observation | `get_machinery_status` catalog row. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

One row with the expected literals, a `plant` operation and an exact `[potato]`
scope. The 28-day lead is published to the agent before ordering. The price
triplet is consumed as purchase / used / lease.

## Gaps

None.
