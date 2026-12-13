# Stage 1: Identity, catalog and acquisition

Verdict: **Functional**, with the COMMON-01 duplicate-buy caveat.

Trace: `buy_machine`/`lease_machine` → catalog row `field_cultivator_15ft` →
`buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:72`) →
equipment/cash posting (`src/farmbench/tools/registry/machinery.ts:1267-1285`) →
`MachineState` → immediate availability (`machineDelivered`
`src/farmbench/engine/machinery.ts:747`) → NAV (`src/farmbench/engine/scoring.ts:814-817`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Id/name/kind/capability | `src/farmbench/catalog/data/equipment.json`; `parseEquipmentCatalog` `src/farmbench/catalog/equipment.ts:191`; `EQUIPMENT_OPERATIONS` `equipment.ts:8` | One row: tillage, T1, tractor, `["till"]` | source-verified |
| New 1,200,000¢ | row `purchase_price_cents`; `machinery.ts:907-911` | Matches | source-verified |
| Used 630,000¢ | row `used_price_cents` | Matches (52.5%) | source-verified |
| Lease 27,000¢/month | row; `leaseMachineCostCents` `equipment-acquisition.ts:107` | Matches | source-verified |
| Zero-day lead | row `lead_time_days:0`; `equipmentLeadTimeDays` `machinery.ts:705-722` | Immediate | source-verified |
| Used condition 58, 2,000 h | `USED_MACHINE_CONDITION` `machinery.ts:692`; `1186-1200` | Matches | source-verified |
| Starting unit condition 60, 600,000¢ | `equipment.json` `starting_fleet` | Matches | source-verified |
| Cash once, idempotent | replay marker `machinery.ts:941-959`; `buyMachine(...,{cashAlreadyPosted:true})` | One posting | source-verified |
| Second buy refused | `duplicateEquipmentAcquisition` `machinery.ts:606-618` | Not refused for starting-fleet ids (the cultivator is one) | source-verified |

## Findings

- **COMMON-01** (Low/Medium): `duplicateEquipmentAcquisition` returns `false`
  for any id in `starting_fleet` (`machinery.ts:611-614`), so a second field
  cultivator can be bought despite the first. Fix: check owned machines
  regardless of the opening fleet. Positive: second buy returns
  `DUPLICATE_EQUIPMENT`. Negative: a different implement still buys.
- **CAP-OBS resolved**: `equipmentCatalog` now publishes `workingWidthM`,
  `workingSpeedKph` and `acresPerHour` (`machinery.ts:698-712`).
