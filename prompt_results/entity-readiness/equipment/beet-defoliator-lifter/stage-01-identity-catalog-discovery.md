# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Catalog entry | `src/farmbench/catalog/data/equipment.json:891-916` — one `beet_defoliator_lifter`: "Beet defoliator + lifter set", kind `specialist`, T3, tractor mount, 200 hp required, 3 m, 2.5 ac/h, purchase 8500000, used 4462500, lease 191250, `capabilities: ["harvest"]`, `crop_scope: ["sugar_beet"]`, lead 42. |
| Loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `specialist` kind at `equipment.ts:56`. |
| Operation | `harvest` in `#EQUIPMENT_OPERATIONS` (`equipment.ts:17`). |
| Alias check | Distinct id from `potato_harvester_2row` and the combine rows; its own fleet record and equipmentId. |
| Exposed surface | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; harvest via `harvest_field` / `start_work_order`. |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` / `#providerVisibleTools`; no placeholder. |
| Lead observability | `get_machinery_status` `equipmentCatalog[].leadTimeDays` = 42. |
| Persisted state | Ids from `nextMachineId`; caller ids echoed. |
| Observation | `get_machinery_status` catalog row. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

One row with the expected literals, a `harvest` operation and an exact
`[sugar_beet]` scope. The 42-day lead is disclosed before ordering. The price
triplet is consumed as purchase / used / lease.

## Gaps

None.
