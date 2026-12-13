# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Distinct catalog ID `grain_truck_second`, name "Second grain truck", kind `truck`, tier T1, 25 t payload, 0.35 L/km, 300 L tank, 4,500,000 c new / 2,362,500 c used / 101,250 c lease, 7-day lead, `haul`/`unload_grain`/`transport_machine` | `src/farmbench/catalog/data/equipment.json` (machine row) | source-verified |
| Loads as its own row, not an alias; duplicate IDs rejected | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| Operations vocabulary | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Per-machine validation | `src/farmbench/catalog/equipment.ts#validateMachine` | source-verified |
| Independent per-machine status | `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status` maps `state.machinery.machines`) | source-verified |
| New/used/lease prices and 7-day lead enforced by the handler | `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `lease_machine`); `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` | source-verified |
| Used mint: condition 58, 2,000 h, last service 2,000 h | `src/farmbench/tools/registry/machinery.ts` (used branch), `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` | source-verified |
| Starting condition/hours/resale | `src/farmbench/catalog/data/equipment.json#starting_fleet` - **no entry for `grain_truck_second`**, so no values exist to invent | source-verified |
| Re-purchase guard | `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition` (blocks a second unit of the same ID unless it is an opening-fleet model) | source-verified |

## Notes

- `grain_truck_second` is a separate catalog row, so it can coexist with the starting `grain_truck_25t`; a second unit of the same model is a different question handled by `duplicateEquipmentAcquisition`.
- Acquisition leads are refused if they would clear the 365-day horizon (`LEAD_TIME_EXCEEDS_HORIZON`).
- Cash and NAV post through `buyMachine`/`sellMachine` (`src/farmbench/engine/equipment-acquisition.ts`) and the single condition-write site `#withRecomputedResale`.
- No runtime acquisition was probed.
