# Stage 2 - Capital (machinery, fuel, shop)

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `buy_machine`/`lease_machine`, `refuel`, `schedule_maintenance`, `repair_machine`, `manage_shop` registered |
| Reachable | Pass - cash/credit, yard tank, parts, bay hours |
| Executed | Pass (source) - machinery Night pass runs every ruleset |
| Effective | Pass (source) - wear, fuel burn and out-of-service gates bind work |
| Observable/recoverable | Pass - repair readiness, `MACHINE_DELIVERED`, shop status |
| Settled/durable | Pass (source) - balanced ledger per job; once keys for repairs |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Acquisition moves ownership with catalog pricing | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents` | SV |
| Night pass services machines and resumes paused orders | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | SV |
| Repair quote is one record (`parts + labour` = debit, paused ids persisted) | `src/farmbench/engine/machinery.ts#machineRepairQuote`, `#pausedWorkOrderIdsForMachine` | SV |
| Shop completion applies the real condition gain | `src/farmbench/engine/shop.ts#completeRepairJob` | SV |
| Fuel burns per operation and reserves a floor | `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `#FUEL_TANK_RESERVE_L` | SV |
| Wear reduces condition | `src/farmbench/engine/machinery.ts#applyMachineWear` | SV |
| Capacity derives from real fleet/hands | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | SV |

## Trace

- Tools: `buy_machine`, `lease_machine`, `refuel`, `schedule_maintenance`, `repair_machine`, `manage_shop` (M/A/E; maintenance E).
- Availability: dealer stock, cash/financing, delivered machine for field work.
- Handler/engine mutation: machine record, condition, fuel tank, out-of-service/readyTick.
- Scheduler/Night: machinery system runs nightly; repair completion resumes only the persisted paused ids.
- Persisted state/invariants: machine ids unique, condition 0..100, fuel integer litres.
- Observation: machinery status, delivery notices, paused-order recovery alerts.
- Ledger/NAV: purchase, fuel, parts and labour post once.
- Rejection/recovery: `MACHINE_AT_FULL_CONDITION`, `INSUFFICIENT_CASH`, parts-in-transit refusal.

## Notes

Four distinct lead-time authorities exist (calibration 2/14/7, machinery 0/5/2, shop 1-5, machinery fallback 0/14/28); only the first feeds the calibration advisory. The live delivery notice comes from `applyDeliveryNotices`.
