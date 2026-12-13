# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional**, with SP-01 on the used NAV basis.

## Claim under test

`sprayer_self_propelled` loads once as "Self-propelled sprayer", a T3 sprayer; `EQUIPMENT_OPERATIONS`
lists `spray` and `transport_machine`; `validateMachine` admits it; status shows condition/hours;
`buy_machine` prices 14,000,000c new, 7,350,000c used and 315,000c lease with a 35-day lead that
delays availability; used mints at 58 / 2000 h; cash, inventory and NAV post once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Loads once | `src/farmbench/catalog/data/equipment.json`; duplicates rejected by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (191-221) | source-verified |
| T3 sprayer, self-propelled | catalog row (`tier: T3`, `kind: sprayer`, `mount: self_propelled`, `working_width_m: 36.6`) | source-verified |
| Capabilities `spray`, `transport_machine` | catalog `capabilities`; `#EQUIPMENT_OPERATIONS` (8-33) | source-verified |
| `validateMachine` admits | `#validateMachine` (227-260) | source-verified |
| Status condition/hours | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` `get_machinery_status` (655-760) | source-verified |
| Prices/lease | catalog row; `buy_machine` 886-910; `lease_machine` 1724-1732 | source-verified |
| 35-day lead delays availability | catalog `lead_time_days: 35`; `#equipmentLeadTimeDays` (705-723); `buy_machine` 1150-1180; `#machineDelivered` (747-756) | source-verified |
| Used 0-day lead | `buy_machine` 910 | source-verified |
| Used 58 / 2000 h | `buy_machine` 1180-1210; `#USED_MACHINE_CONDITION` (692) | source-verified |
| T3 qualification gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (38-50); `machinery.ts` 872-882, 1712-1722 | source-verified |
| Lease recurs | `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight` (464); `finance-system.ts` 190 | source-verified |
| NAV includes machines | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007 | source-verified |

## Trace

- Tools: `buy_machine` (`machinery.ts` 848), `lease_machine` (1689), `get_machinery_status` (655).
- Handler -> engine: `equipment-acquisition.ts#buyMachine` (53-80).
- Persisted state: `FarmState.machinery.machines`; lease stamps; invariants.
- Observation: status tool. Ledger/NAV: cash debit, machinery NAV bucket.

## Finding SP-01 (Medium) - used NAV basis

Paid 7,350,000c; day-0 NAV basis `14,000,000 x 0.58 x (1 - 0.4 - 0.1) x 0.75 = 3,045,000c`
(`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` 127-142) - a ~4,305,000c
immediate NAV loss. Fix: price used from the same basis plus margin, or mint a consistent
condition. Positive regression: day-0 NAV within the documented dealer margin. Negative
regression: leased kit keeps NAV 0.

## Notes

T3 acquisition requires `equipment_training`; the refusal names `manage_workforce` and the
certification. The 35-day lead is real for new units and refused if it cannot clear the year
(`LEAD_TIME_EXCEEDS_HORIZON`); used units are yard-immediate by design.
