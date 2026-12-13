# Stage 1 - Identity and catalog

Verdict: **Pass** (source-verified). `skid_loader_blade` is one distinct catalog
machine: T1 loader attachment, 2.1 m wide, 1.2 t rated, `construct` capable,
0-day lead, with its own price triplet.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| Exactly one `skid_loader_blade` row named "Skid loader blade" | `src/farmbench/catalog/data/equipment.json`; duplicate ids rejected by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| T1, `kind: loader`, `mount: self_propelled` | catalog row; `src/farmbench/catalog/equipment.ts#MachineSchema` | source-verified |
| 2.1 m width, `ratedLoadT: 1.2` | catalog row | source-verified |
| 180,000c new / 90,000c used / 4,800c month lease | catalog row price fields | source-verified |
| `construct` capability and published operation | row `capabilities: ["construct"]`; `#EQUIPMENT_OPERATIONS` contains `construct` | source-verified |
| `grade` sub-task | row `suitableConstructTasks: ["grade"]`; `src/farmbench/engine/application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY.skid_loader_blade = ['grade']` | source-verified |
| 0-day lead | row `lead_time_days: 0`; `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` | source-verified |
| Separately exposed from `skid_loader` | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` catalog list keyed by `equipmentId` plus the owned-fleet list | source-verified |

## Trace

`get_machinery_status` (`machineryToolEntries`, domain `machinery`, phase `*`)
projects every catalog row; the blade appears once. No state exists before
acquisition. Catalog immutability is enforced by
`src/farmbench/catalog/loader.ts#hashCatalogBundle`.

## Gaps

None at this stage.
