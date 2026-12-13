# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `tmr_mixer`: "TMR mixer wagon", kind `specialist`, tier T1, mount `tractor`, required 75 hp, 5 L/h, null tank, 3,500,000 c new / 1,800,000 c used / 78,000 c lease, 7-day lead, `construct` | `src/farmbench/catalog/data/equipment.json` (machine row) | source-verified |
| Loads once; duplicate IDs rejected | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| `construct` is an operation | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Used mint 58 / 2,000 h | `src/farmbench/tools/registry/machinery.ts` (used branch); `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` | source-verified |
| Cash/NAV once | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#withRecomputedResale`; `leaseMachineCostCents` | source-verified |
| 7-day lead stamped on the machine | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`; `buy_machine` availability stamp | source-verified |
| Specialist tier gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (T2/T3 gated; T1 passes) | source-verified |

## Notes

- The catalog marks the wagon `mount: tractor` with `required_power_hp: 75`, and the catalog asserts a tractor of at least 75 hp exists (`utility_tractor_75`). The `mix_tmr` handler uses the wagon directly, not a tractor binding (stage 2).
- A leased wagon is a cash flow with an expiry (`leaseExpiryYearIndex/Day`); `mix_tmr` refuses an expired lease. Leased assets carry zero resale NAV (`realisticResaleValueCents`).
- No runtime acquisition was probed.
