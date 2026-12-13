# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional**, with RT3-01 on the used NAV basis.

## Claim under test

`row_crop_tractor_300` loads once as "Row-crop tractor (300 hp)", a T3 tractor at 300 hp absent
from the starting fleet; `validateMachine` admits it; status shows it only after acquisition;
`buy_machine` prices 16,000,000c new, 8,400,000c used and 360,000c lease with a 21-day lead that
delays availability and cannot be bypassed; used mints at 58 / 2000 h; cash, inventory and NAV
post once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Loads once | `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (191-221) rejects duplicates | source-verified |
| T3 / 300 hp / tractor | catalog row (`tier: T3`, `power_hp: 300`, `kind: tractor`, `mount: self_propelled`) | source-verified |
| `transport_machine` | catalog `capabilities`; `#EQUIPMENT_OPERATIONS` (8-33) | source-verified |
| `validateMachine` admits it | `#validateMachine` (227-260) | source-verified |
| Absent from starting fleet | `starting_fleet` in `equipment.json` lists utility_tractor_75, row_crop_tractor_150, combine_class7 and others but not this id | source-verified |
| Status shows condition/hours after acquisition | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` `get_machinery_status` (655-760) maps `state.machinery.machines` | source-verified |
| Prices / lease | catalog row; `buy_machine` 886-910; `lease_machine` 1724-1732 | source-verified |
| 21-day lead delays availability | catalog `lead_time_days: 21`; `#equipmentLeadTimeDays` (705-723); `buy_machine` 1150-1180 stamps `availableYearIndex/Day`; `#machineDelivered` (747-756) gates binding | source-verified |
| Lead cannot be bypassed in-year | `buy_machine` refuses an order arriving after day 365 (`LEAD_TIME_EXCEEDS_HORIZON`, ~980) | source-verified |
| Used has 0-day lead | `buy_machine` 910 (`used ? 0 : ...`) - the documented used-market immediacy | source-verified |
| Used 58 / 2000 h | `buy_machine` 1180-1210; `#USED_MACHINE_CONDITION` (692) | source-verified |
| T3 qualification gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (38-50); refusal `machinery.ts` 872-882, 1712-1722 | source-verified |
| Qualification obtainable | `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS` (1148-1155) includes `equipment_training` | source-verified |
| Lease recurs | `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight` (464); `finance-system.ts` 190 | source-verified |
| NAV includes machines | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007 | source-verified |

## Trace

- Tools: `buy_machine` (`machinery.ts` 848), `lease_machine` (1689), `get_machinery_status` (655).
- Handler -> engine: `equipment-acquisition.ts#buyMachine` (53-80).
- Persisted state: `FarmState.machinery.machines`; lease stamps; `assertStateInvariants`.
- Observation: status tool. Ledger/NAV: cash debit, machinery NAV bucket.

## Finding RT3-01 (Medium) - used NAV basis

Paid 8,400,000c; day-0 NAV basis `16,000,000 x 0.58 x (1 - 0.4 - 0.1) x 0.75 = 3,480,000c`
(`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` 127-142) - a ~4,920,000c
immediate NAV loss. Fix: price used from the same basis plus margin, or mint a consistent
condition. Positive regression: day-0 NAV within the documented dealer margin. Negative
regression: leased kit keeps NAV 0.

## Notes

The 21-day lead is real for new units, but a used unit is yard-immediate by design, so "cannot be
bypassed" holds only for the new-unit path. T3 acquisition additionally requires
`equipment_training`; the refusal names `manage_workforce` and the certification.
