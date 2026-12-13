# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional**, with C9-01 on the used NAV basis.

## Claim under test

`combine_class9` loads once as "Combine (class 9)", a T2 combine absent from the starting fleet;
operations list `harvest`, `unload_grain`, `transport_machine`; `validateMachine` admits it; status
shows it only after acquisition with a 420 bu tank; `buy_machine` prices 24,000,000c new,
12,600,000c used and 540,000c lease with a 35-day lead that delays availability and cannot be
bypassed; used mints at 58 / 2000 h; cash, inventory and NAV post once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Loads once | `src/farmbench/catalog/data/equipment.json`; duplicates rejected by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (191-221) | source-verified |
| T2 combine, 420 bu | catalog row (`tier: T2`, `kind: combine`, `grain_tank_bu: 420`, `acres_per_hour: 7`) | source-verified |
| Capabilities | catalog `capabilities: ["harvest","unload_grain","transport_machine"]`; `#EQUIPMENT_OPERATIONS` (8-33) | source-verified |
| `validateMachine` admits | `#validateMachine` (227-260) | source-verified |
| Absent from starting fleet | `starting_fleet` in `equipment.json` lists utility_tractor_75, row_crop_tractor_150, combine_class7 and others but not this id | source-verified |
| Status after acquisition | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` `get_machinery_status` (655-760) maps `state.machinery.machines` | source-verified |
| Prices/lease | catalog row; `buy_machine` 886-910; `lease_machine` 1724-1732 | source-verified |
| 35-day lead delays availability | catalog `lead_time_days: 35`; `#equipmentLeadTimeDays` (705-723); `buy_machine` 1150-1180; `#machineDelivered` (747-756) | source-verified |
| Lead cannot be bypassed in-year | `buy_machine` refuses an order arriving after day 365 (`LEAD_TIME_EXCEEDS_HORIZON`, ~980) | source-verified |
| Used 0-day lead | `buy_machine` 910 | source-verified |
| Used 58 / 2000 h | `buy_machine` 1180-1210; `#USED_MACHINE_CONDITION` (692) | source-verified |
| T2 qualification gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (38-50); `machinery.ts` 872-882, 1712-1722 | source-verified |
| Qualification obtainable | `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS` (1148-1155) includes `equipment_training` | source-verified |
| Lease recurs | `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight` (464); `finance-system.ts` 190 | source-verified |
| NAV includes machines | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007 | source-verified |

## Trace

- Tools: `buy_machine` (`machinery.ts` 848), `lease_machine` (1689), `get_machinery_status` (655).
- Handler -> engine: `equipment-acquisition.ts#buyMachine` (53-80).
- Persisted state: `FarmState.machinery.machines`; lease stamps; invariants.
- Observation: status tool. Ledger/NAV: cash debit, machinery NAV bucket.

## Finding C9-01 (Medium) - used NAV basis

Paid 12,600,000c; day-0 basis `24,000,000 x 0.58 x (1 - 0.4 - 0.1) x 0.75 = 5,220,000c`
(`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` 127-142) - a ~7,380,000c
immediate NAV loss. Fix: price used from the same basis plus margin, or mint a consistent
condition. Positive regression: day-0 NAV within the documented dealer margin. Negative
regression: leased kit keeps NAV 0.

## Notes

The T2 gate requires `equipment_training`; the refusal names `manage_workforce` and the
certification. The 35-day lead is real for new units; used units are yard-immediate by design.
