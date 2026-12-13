# Stage 1 - Identity, catalog and discovery

Verdict: **Pass** (source-verified). The prompt's opening premise that no entry exists is stale: `equipment.json` has exactly one `flower_cutter` row, and the prompt's own post-remediation notes record that resolution.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| Exactly one row, name "Flower cutting bar and bunching wagon" | `src/farmbench/catalog/data/equipment.json`; duplicates rejected by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| T1, `kind: mower`, `mount: tractor`, `required_power_hp: 55` | catalog row; `src/farmbench/catalog/equipment.ts#MachineSchema`; tractor-implement power rule in `#validateMachine` | source-verified |
| 2.4 m width, 2.5 ac/h, 7-day lead | catalog row (`working_width_m`, `acres_per_hour`, `lead_time_days`) | source-verified |
| 850,000c new / 450,000c used / 19,000c month lease | catalog row | source-verified |
| Operations `harvest` and `cut_flowers` | row `capabilities`; `#EQUIPMENT_OPERATIONS` contains both | source-verified |
| Exact crop scope `[cut_flowers, sunflower_flowers]` | row `crop_scope`; `src/farmbench/catalog/schemas.ts#CROP_IDS` contains both | source-verified |
| Exposed provider-visibly | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` `equipmentCatalog` projection; no shadow registration (one entry per tool name in `TOOL_REGISTRY`) | source-verified |
| No stem-cut rate field | `MachineSchema` has no stem-rate field; `acres_per_hour` is the published capacity | source-verified |

## Trace

`get_machinery_status` (`machineryToolEntries`, domain `machinery`, phase `*`) -> catalog projection. Static, immutable row hashed by `src/farmbench/catalog/loader.ts#hashCatalogBundle`. No state before purchase.

## Gaps

The row publishes no explicit stem-cut rate; the hand-cut crew hours live in `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` instead (stage 4). This is a documentation-level gap, not a blocking one.
