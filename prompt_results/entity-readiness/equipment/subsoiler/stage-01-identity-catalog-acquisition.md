# Stage 1: Identity, catalog and acquisition

Verdict: **Functional**.

Trace: `buy_machine`/`lease_machine` → catalog row `subsoiler` →
`buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:72`) →
equipment/cash posting (`src/farmbench/tools/registry/machinery.ts:1267-1285`) →
`MachineState` → `machineDelivered` (`src/farmbench/engine/machinery.ts:747`) →
`MACHINE_DELIVERED` notice (`src/farmbench/engine/machinery-system.ts:2267`) →
NAV (`src/farmbench/engine/scoring.ts:814-817`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Id `subsoiler`, name "Subsoiler", tillage T1 `till` | `src/farmbench/catalog/data/equipment.json`; `parseEquipmentCatalog` `src/farmbench/catalog/equipment.ts:191`; `EQUIPMENT_OPERATIONS` `equipment.ts:8` | One row: tractor mount, `["till"]` | source-verified |
| New 900,000¢ | row `purchase_price_cents`; `machinery.ts:907-911` | Matches | source-verified |
| Used 472,500¢ | row `used_price_cents` | Matches (52.5%) | source-verified |
| Lease 20,250¢/month | row; `leaseMachineCostCents` `equipment-acquisition.ts:107` | Matches | source-verified |
| 7-day lead | row `lead_time_days:7`; `equipmentLeadTimeDays` `machinery.ts:705-722` | New waits 7 days; used is immediate (`machinery.ts:910`) | source-verified |
| Used condition 58, 2,000 h | `USED_MACHINE_CONDITION` `machinery.ts:692`; `1186-1200` | Matches | source-verified |
| T1 tier gate admits | `machineTierAllowedFor` `equipment-acquisition.ts:48` | T1 returns true without a certification | source-verified |
| Cash once, idempotent | replay marker `machinery.ts:941-959`; `buyMachine(...,{cashAlreadyPosted:true})` | One posting | source-verified |
| Lease is never free equity | expiry stamps; `repossessExpiredLeases` `machinery-system.ts:1641`; lease-expired refusal `machine-capability.ts:160-181`; leased resale 0 `machinery.ts:623` | Matches | source-verified |

## Notes

- The subsoiler is not in the starting fleet, so `duplicateEquipmentAcquisition`
  (`machinery.ts:606-618`) refuses a second purchase of this id.
