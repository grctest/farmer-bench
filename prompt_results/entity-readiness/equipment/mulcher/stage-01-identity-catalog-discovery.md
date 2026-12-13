# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

Trace: `parseEquipmentCatalog` (`src/farmbench/catalog/equipment.ts:191`) →
`EQUIPMENT_OPERATIONS` (`equipment.ts:8`) → `TOOL_REGISTRY`/
`providerVisibleTools` (`src/farmbench/tools/registry.ts:986`) →
`get_machinery_status` projection (`src/farmbench/tools/registry/machinery.ts:690-712`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| One `mulcher` entry, name `Mulcher` | `src/farmbench/catalog/data/equipment.json`; duplicate guard `equipment.ts:197-204` | Exactly one | source-verified |
| Class `mulcher` T1, 75 hp, 4.6 m, 8 ac/h, `mulch` + `terminate_cover` | row fields; `EQUIPMENT_OPERATIONS` | Matches | source-verified |
| Cash 1,200,000¢, secondary 630,000¢, lease 27,000¢ | row `purchase_price_cents`/`used_price_cents`/`lease_cents_per_month` | Matches (52.5% used) | source-verified |
| Zero-day lead | row `lead_time_days:0`; `equipmentLeadTimeDays` `src/farmbench/engine/machinery.ts:705-722` | Immediate | source-verified |
| Both operations provider-visible | machinery tool surface + `terminate_cover` through work-order tools (`start_work_order`, `terminate_crop`) | Yes | source-verified |
| Neither operation is a shadow alias of `mow_forage` | `mow_forage` is a separate operation routed to the forage plan (`src/farmbench/tools/registry-work-orders.ts:732-760`); `mulch`/`terminate_cover` settle crop-operations branches (`src/farmbench/engine/crop-operations.ts:1436-1530, 2100-2160`) | Distinct handlers and effects | source-verified |
| `terminate_cover` not silently phase-locked | tool phase is the normal work phase (`M/A/E`), not a single phase | Yes | source-verified |
| Prices are live inputs | purchase `machinery.ts:907-911`; lease `leaseMachineCostCents` `src/farmbench/engine/equipment-acquisition.ts:107`; used `machinery.ts:906-911` | Yes | source-verified |
