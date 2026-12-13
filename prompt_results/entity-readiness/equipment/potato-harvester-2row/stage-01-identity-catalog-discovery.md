# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Catalog entry | `src/farmbench/catalog/data/equipment.json:864-889` — one `potato_harvester_2row`: "Potato harvester (2-row trailed)", kind `specialist`, T2, tractor mount, 150 hp, 1.8 m, 2 ac/h, purchase 6800000, used 3570000, lease 153000, `capabilities: ["harvest"]`, `crop_scope: ["potato"]`, lead 35. |
| Loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `specialist` kind at `equipment.ts:56`. |
| Operation | `harvest` in `#EQUIPMENT_OPERATIONS` (`equipment.ts:17`). |
| Alias check | Distinct id from the combine rows and `beet_defoliator_lifter`; the separate machine record carries its own equipmentId, so no collapse. |
| Exposed surface | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; harvest via `harvest_field` / `start_work_order`. |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` / `#providerVisibleTools`; no placeholder. |
| Lead observability | `get_machinery_status` `equipmentCatalog[].leadTimeDays` = 35. |
| Persisted state | Ids from `nextMachineId`; caller ids echoed. |
| Observation | `get_machinery_status` catalog row. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

One row with the expected literals, a `harvest` operation and an exact
`[potato]` scope. The 35-day lead is disclosed before ordering. The price
triplet is consumed as purchase / used / lease.

## Gaps

None.
