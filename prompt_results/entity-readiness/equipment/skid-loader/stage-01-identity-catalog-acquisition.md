# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `skid_loader`: "Skid loader", kind `loader`, tier T1, 5 L/h, 70 L tank, 3,000,000 c new / 1,575,000 c used / 67,500 c lease, 0-day lead, `construct`, `ratedLoadT` 1.5, suitable tasks grade/dig/lift/carry | `src/farmbench/catalog/data/equipment.json` (machine row) | source-verified |
| Loads as its own row, duplicate IDs rejected | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| `construct` is an operation | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Machine validation | `src/farmbench/catalog/equipment.ts#validateMachine` | source-verified |
| Status exposes condition and hours | `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`) | source-verified |
| New/used/lease prices; 0-day lead | `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `lease_machine`); `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (catalog 0 is a valid non-negative integer) | source-verified |
| Used mint 58 / 2,000 h | `src/farmbench/tools/registry/machinery.ts` (used branch); `#USED_MACHINE_CONDITION` | source-verified |
| Immediate availability at 0-day lead | arrival ordinal = today, `machineDelivered` true (`src/farmbench/engine/machinery.ts#machineAvailableOrdinal`, `#machineDelivered`) | source-verified |
| Cash/NAV once | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#withRecomputedResale` | source-verified |

## Notes

- `skid_loader` is not part of the opening fleet; it must be bought or leased.
- No runtime purchase was probed.
