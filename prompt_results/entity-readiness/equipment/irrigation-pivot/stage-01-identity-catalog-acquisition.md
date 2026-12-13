# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `irrigation_pivot`: "Irrigation pivot (installed per field)", kind `irrigation`, tier T2, 12 L/h, 100 L tank, 12,000,000 c new, used null, lease null, 28-day lead, `irrigate_run`/`winterise_irrigation` | `src/farmbench/catalog/data/equipment.json` (machine row) | source-verified |
| Loads once; duplicate IDs rejected | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| Operations listed | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Machine validation | `src/farmbench/catalog/equipment.ts#validateMachine` | source-verified |
| Installed field exposed | `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`: `installedFieldId`) | source-verified |
| 28-day lead delays availability | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`; `buy_machine` stamps `availableYearIndex/Day` and refuses a lead past the horizon | source-verified |
| Used refused | `src/farmbench/tools/registry/machinery.ts` (`buy_machine`: null used price -> `USED_UNAVAILABLE`) | source-verified |
| Lease refused | `src/farmbench/tools/registry/machinery.ts` (`lease_machine`: null monthly -> `LEASE_UNAVAILABLE`) | source-verified |
| Cash/NAV once | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#withRecomputedResale` | source-verified |

## Notes

- The pivot is a T2 asset, so `machineTierAllowedFor` also gates the purchase on operator qualification (`equipment_training`), a real reachability prerequisite.
- No runtime purchase was probed.
