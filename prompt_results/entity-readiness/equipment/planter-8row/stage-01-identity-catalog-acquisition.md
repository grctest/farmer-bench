# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `planter_8row`: "Planter (8-row)", kind `planter`, tier T1, mount `tractor`, required 75 hp, 6.1 m, 5 ac/h, 2,800 kg, 1,800,000 c new / 945,000 c used / 40,500 c lease, 0-day lead, `plant` | `src/farmbench/catalog/data/equipment.json` (machine row) | source-verified |
| Starting fleet unit: condition 65, no hours, 1,000,000 c resale | `src/farmbench/catalog/data/equipment.json#starting_fleet` | source-verified |
| Loads once; duplicates rejected | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| `plant` is an operation | `#EQUIPMENT_OPERATIONS` | source-verified |
| Used mint 58 / 2,000 h | `src/farmbench/tools/registry/machinery.ts` (used branch); `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` | source-verified |
| 0-day lead is immediate but still goes through the availability stamp | `#equipmentLeadTimeDays`; `#machineAvailableOrdinal`, `#machineDelivered` | source-verified |
| Cash/NAV once | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#withRecomputedResale` | source-verified |

## Notes

- The opening unit is condition 65 with a 1,000,000 c resale anchor; the catalog row's own starting values are read from `starting_fleet`, not invented.
- The planter is a tractor implement, so it is acquired as a machine but worked through a tractor binding (stage 2).
- No runtime acquisition was probed.
