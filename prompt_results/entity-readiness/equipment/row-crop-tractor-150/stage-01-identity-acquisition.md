# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional**, with the T2 qualification gate reachable and UT-style economic notes (RT1-01).

## Claim under test

`row_crop_tractor_150` loads once as "Row-crop tractor (150 hp)", a T2 tractor at 150 hp with
`transport_machine`; `validateMachine` admits it; status exposes condition/hours; `buy_machine`
prices 7,000,000c new, 3,675,000c used and 157,500c lease with a 7-day lead that delays
availability; a used unit mints at condition 58 / 2,000 h; cash, inventory and NAV post once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Catalog row loads once | `src/farmbench/catalog/data/equipment.json`; duplicate ids rejected by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (191-221) | source-verified |
| T2 / 150 hp / tractor / self-propelled | catalog row (`tier: T2`, `power_hp: 150`, `kind: tractor`, `mount: self_propelled`) | source-verified |
| `transport_machine` | catalog `capabilities`; `#EQUIPMENT_OPERATIONS` (8-33) | source-verified |
| `validateMachine` admits it | `#validateMachine` (227-260) | source-verified |
| Status exposes condition/hours | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` `get_machinery_status` (655-760) | source-verified |
| Prices 7,000,000 / 3,675,000 / 157,500 | catalog row; `buy_machine` 886-910; `lease_machine` 1724-1732 | source-verified |
| 7-day lead delays availability | catalog `lead_time_days: 7`; `#equipmentLeadTimeDays` (705-723); `buy_machine` 1150-1180 stores `availableYearIndex/Day`; `#machineDelivered` (747-756) gates binding |
| Used delivers immediately | `buy_machine` 910: `leadTimeDays = used ? 0 : ...` | source-verified |
| Used mints at 58 / 2000 h | `buy_machine` 1180-1210; `#USED_MACHINE_CONDITION` (692) | source-verified |
| T2 acquisition qualification gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (38-50); refusal at `machinery.ts` 872-882 and 1712-1722 |
| Qualification is obtainable | `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS` (1148-1155) includes `equipment_training`; exam path 1100-1145 |
| Lease recurs at Night | `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight` (464); `finance-system.ts` 190; repossession `machinery-system.ts` 687/1641 |
| NAV includes machines | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007 |

## Trace

- Tools: `buy_machine` (`machinery.ts` 848), `lease_machine` (1689), `get_machinery_status` (655).
- Availability: machinery domain, phase `M/A/E`; no state predicate beyond phase.
- Handler -> engine: `equipment-acquisition.ts#buyMachine` (53-80); lease stamps expiry consumed
  by `machineryLeaseNight`/`repossessExpiredLeases`.
- Persisted state/invariants: `FarmState.machinery.machines`; `assertStateInvariants`.
- Observation: status tool; ledger/NAV: cash debit and the machinery NAV bucket.

## Finding RT1-01 (Medium) - used NAV basis

At condition 58 / 2000 h the used unit costs 3,675,000c but its day-0 NAV basis is
`7,000,000 x 0.58 x (1 - 0.4 - 0.1) x 0.75 = 1,522,500c` (same `appraisalResaleCents` chain as
`src/farmbench/engine/transaction-friction.ts` 127-142), a ~2,152,500c immediate NAV loss.
Fix: price used units from the hours/haircut basis plus a dealer margin, or mint a consistent
condition. Owner: `src/farmbench/engine/machinery.ts#realisticResaleValueCents`,
`src/farmbench/tools/registry/machinery.ts#buy_machine`.
Positive regression: day-0 NAV within the documented margin of the price. Negative regression:
leased kit keeps NAV 0.

## Notes

Unlike the 75 hp machine, the T2 tractor is not acquirable until the farm holds `equipment_training`
(worker cert or `operatorQualifiedTiers`). The refusal names the exact enabling tool/action and the
cert is a real exam, so this is an actionable gate, not hidden state.
