# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `grain_truck_25t`: name "Grain truck + trailer (25 short tons)", kind `truck`, tier `T1`, payload 25 short tons, 0.35 L/km, 300 L tank, 4,000,000 c new / 2,100,000 c used / 90,000 c lease, 7-day lead, capabilities `haul`, `unload_grain`, `transport_machine` | `src/farmbench/catalog/data/equipment.json` (machine row) | source-verified |
| Catalog load + duplicate-id rejection | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| Operation vocabulary contains `haul`, `unload_grain`, `transport_machine` | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Per-machine validation (positive published speed, mount/kind rules) | `src/farmbench/catalog/equipment.ts#validateMachine` | source-verified |
| Starting fleet entry: condition 60, 6,500 engine hours, 2,200,000 c resale | `src/farmbench/catalog/data/equipment.json` (`starting_fleet`) | source-verified |
| New purchase at catalog price with 7-day lead; used delivers immediately at condition 58 / 2,000 h; lease priced per month | `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `lease_machine`), `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`, `#equipmentLeadTimeDays` | source-verified |
| Resale value feeds NAV | `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `src/farmbench/engine/scoring.ts` (machinery bucket) | source-verified |

## Notes

- `buy_machine` mints a used unit with `condition: USED_MACHINE_CONDITION` (58) and `engineHours: 2000` (`src/farmbench/tools/registry/machinery.ts`, used branch), distinct from the starting instance.
- A new order whose lead time would clear the horizon is refused with `LEAD_TIME_EXCEEDS_HORIZON`, so a 7-day lead is enforced, not advisory.
- The starting 2,200,000 c is a `resale_value_cents` basis; `realisticResaleValueCents` applies hours/age depreciation and the 25% used-sale haircut, and scoring consumes that same figure. It is not a dead notice.
- No runtime acquisition was probed; prices and mint values are source-verified arithmetic.
