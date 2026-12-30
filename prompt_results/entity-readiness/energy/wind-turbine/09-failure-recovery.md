# 09 — Failure modes and recovery

## Stage verdict

**Partially functional** (source-verified). Every enumerated guard is specific,
non-destructive and points to a registered enabling tool, and no guard mints
cash. One recovery path is missing: a storm-damaged energy structure cannot be
repaired through `repair_structure`, because conversion never stamps the
construct work-order provenance that the repair gate requires (EN-WIN-06).

## Evidence matrix

| Failure | Tool / code | Non-destructive? | Recovery / enabling | Class |
|---|---|---|---|---|
| Field has a standing crop | `FIELD_HAS_CROP`, `enablingTool: 'terminate_crop'` | yes, guards before posting | terminate the crop, retry | source-verified |
| Field occupied by another enterprise | `FIELD_OCCUPIED`, `enablingTool: 'get_field_status'` | yes | inspect the occupying enterprise and release it, retry | source-verified |
| Already converted | `ALREADY_CONVERTED` (i.e. `energyUse` present) | yes | `retire_enterprise` first | source-verified |
| 20-site cap | `RECORD_CAP_EXCEEDED`, no mutation | yes | retire a site, retry | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS`, `enablingTool: 'borrow_operating_line'` | yes | raise cash / borrow | source-verified |
| Settle before day 365 | `NOT_DUE` | yes | wait; no cash | source-verified |
| Duplicate settlement | `ALREADY_SETTLED`, pays nothing | yes | none needed | source-verified |
| No energy sites | `NO_ENERGY_SITES`, `enablingTool: 'convert_field_to_energy'` | yes | convert a field | source-verified |
| Caller-supplied kWh | schema admits `exportKwh`; handler ignores and echoes `ignoredArgs` (export); `settle_energy_contracts` ignores all args | yes | use the meter | source-verified |
| Export while the grid is down | `GRID_DOWN`; meter and cash preserved | yes | wait for restoration (`get_power_status`) | source-verified |
| Pledged site | `SALE_REQUIRES_LIEN_RELEASE`, enabling `pay_off_lien`/`release_lien` | yes | release the lien | source-verified |
| Storm damage | structure condition reduced by `applyStructureWeatherDamage`; `energyCapacityFactor` lowers future settlement | n/a | **no usable repair**: `repair_structure` returns `PRECONDITION_FAILED` for energy structures | source-verified |

Every `enablingTool` string emitted by these paths resolves to a registered
tool (`terminate_crop`, `borrow_operating_line`, `release_lien`, `pay_off_lien`,
`retire_enterprise`, `convert_field_to_energy`, `settle_energy_contracts`,
`settle_power_export`, `get_power_status`, `repair_structure`,
`get_field_status`), checked with `findTool`.

## Storm-damage recovery detail

`applyStructureWeatherDamage` (events.ts:1189) damages every structure on a
storm event, including an `ENERGY-*` structure, with no `structureIds` filter.
`repair_structure` requires `structure.constructReady === true`,
`lastConstructWorkOrderId` matching a completed `construct` work order and a
delivered loader; `convertFieldToEnergy` never sets those. So the condition loss
is permanent and only retires via `retire_enterprise` at the written-down resale.

## Gaps

- **EN-WIN-06 (Medium)**: storm-damaged wind sites have no repair path; the
  only exit is a full retirement at reduced resale.
- **EN-WIN-09 (Low)**: `NOT_DUE` advertises itself as the enabling tool.
