# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Catalog entry | `src/farmbench/catalog/data/equipment.json:662-687` — exactly one `mechanical_weeder`: "Mechanical weeder", kind `weeder`, T1, tractor mount, 75 hp required, 6.1 m, `acres_per_hour` null, purchase 900000, used 472500, lease 20250, `capabilities: ["weed"]`, lead 0. |
| Loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `weeder` is in `EquipmentKindSchema` (`equipment.ts:47`). |
| Operation authority | `#EQUIPMENT_OPERATIONS` includes `weed` (`equipment.ts:13`); coverage assertion requires a chain. |
| Distinct from row hoe | A separate `row_hoe` row exists (400,000¢); the weed ladder resolves the tool from the owned `equipmentId` (`application-constraints.ts#weedToolForOrder`, `:997-1030`), so the two are not collapsed. |
| Exposed surface | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (status/buy/lease/sell), generic `start_work_order` (`registry/scheduler.ts:340`). |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` / `#providerVisibleTools`; no placeholder flag. |
| Persisted state | `nextMachineId` issues the id; caller ids echoed in `ignoredArgs`. |
| Observation | `get_machinery_status` catalog row (price, used, lease, width, hp, capabilities). |
| Ledger / NAV | None in this stage. |
| Evidence class | source-verified. |

## Assessment

One row, the expected literals, and a distinct identity from the cheaper
`row_hoe`. `weed` is a live operation and the price triplet is consumed as
purchase / used / monthly lease by the acquisition handlers.

## Gaps

None.
