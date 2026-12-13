# Stage 1 - Identity and catalog

Verdict: **Pass** (source-verified). `skid_loader_forks` is one distinct catalog
machine with its own id, name, prices, width and rating.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| Exactly one row, name "Skid loader pallet forks" | `src/farmbench/catalog/data/equipment.json`; duplicate ids rejected by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| T1, `kind: loader`, `mount: self_propelled` | catalog row; `#MachineSchema` | source-verified |
| 1.2 m width, `ratedLoadT: 1.0` | catalog row | source-verified |
| 165,000c new / 82,500c used / 4,400c month lease | catalog row | source-verified |
| `construct` capability | row `capabilities: ["construct"]`; `#EQUIPMENT_OPERATIONS` includes `construct` | source-verified |
| `lift`/`carry` sub-tasks | row `suitableConstructTasks`; `src/farmbench/engine/application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY.skid_loader_forks = ['lift','carry']` | source-verified |
| 0-day lead | row `lead_time_days: 0`; `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` | source-verified |
| Separate from the loader | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` lists catalog rows by `equipmentId` and fleet records separately | source-verified |

## Trace

`get_machinery_status` (`machineryToolEntries`, domain `machinery`, phase `*`)
projects the row once. No state before purchase; catalog immutability enforced by
`src/farmbench/catalog/loader.ts#hashCatalogBundle`.

## Gaps

None.
