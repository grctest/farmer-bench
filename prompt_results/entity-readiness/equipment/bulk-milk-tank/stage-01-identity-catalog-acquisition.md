# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `bulk_tank`: "Bulk milk tank (2000 L)", kind `specialist`, tier T1, `construct`, `milk_capacity_l: 2000`, 2,200,000 c new / 1,100,000 c used / 50,000 c lease, 14-day lead | `src/farmbench/catalog/data/equipment.json` (machine row) | source-verified |
| Loads once; duplicates rejected | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| Used mint 58 / 2,000 h | `src/farmbench/tools/registry/machinery.ts` (used branch); `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` | source-verified |
| 14-day lead delays activation | `#equipmentLeadTimeDays`; `#machineDelivered`; `buy_machine` horizon guard | source-verified |
| Cash/NAV once; lease expiry | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`; `#bulkTankServiceable` | source-verified |
| Specialist tier gate | `#machineTierAllowedFor` | source-verified |

## Notes

- The tank is not in the opening fleet; it must be bought or leased.
- Leased resale is zero in `realisticResaleValueCents`; a lease never becomes a free permanent asset.
- No runtime acquisition was probed.
