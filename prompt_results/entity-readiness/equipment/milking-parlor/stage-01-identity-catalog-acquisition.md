# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `milking_parlor`: "Milking parlor (6-stall)", kind `specialist`, tier T1, `construct`, 6 `stalls`, 9,000,000 c new / 4,500,000 c used / 200,000 c lease, 28-day lead | `src/farmbench/catalog/data/equipment.json` (machine row) | source-verified |
| Loads once; duplicates rejected | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| Used mint 58 / 2,000 h | `src/farmbench/tools/registry/machinery.ts` (used branch); `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` | source-verified |
| 28-day lead activates only after delivery | `#equipmentLeadTimeDays`; `#machineDelivered`; `buy_machine` availability stamp and `LEAD_TIME_EXCEEDS_HORIZON` guard | source-verified |
| Cash/NAV once; lease is a term with expiry | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`; `#parlorLeaseExpired` | source-verified |
| Specialist tier gate | `#machineTierAllowedFor` | source-verified |
| Calibration seeds parlor fields | `src/farmbench/tools/registry/machinery-logistics.ts` (`vacuumKpa: 42`, `linerHours: 0` for `milking_parlor`) | source-verified |

## Notes

- A leased parlor is refused for milking once its term ends (`parlorLeaseExpired` -> `PREREQUISITE`, enabling `lease_machine`) before the Night lease-return removes it; a lease never mints a permanent asset, and leased resale is zero in `realisticResaleValueCents`.
- No runtime acquisition was probed.
