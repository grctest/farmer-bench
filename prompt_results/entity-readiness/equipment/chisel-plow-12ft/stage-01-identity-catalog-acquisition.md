# Stage 1: Identity, catalog and acquisition

Verdict: **Functional**, with the COMMON-01 duplicate-buy caveat for
starting-fleet equipment.

Trace: `buy_machine`/`lease_machine` → catalog row `chisel_plow_12ft` →
`buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:72`) →
equipment/cash posting (`src/farmbench/tools/registry/machinery.ts:1267-1285`) →
`MachineState` → immediate availability (`machineDelivered`
`src/farmbench/engine/machinery.ts:747`) → NAV (`src/farmbench/engine/scoring.ts:814-817`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Id/name/kind/capability | `src/farmbench/catalog/data/equipment.json`; `parseEquipmentCatalog` `src/farmbench/catalog/equipment.ts:191`; `EQUIPMENT_OPERATIONS` `equipment.ts:8` | One row: tillage, T1, tractor, `["till"]` | source-verified |
| New 1,400,000¢ | row `purchase_price_cents`; `machinery.ts:907-911` | Matches | source-verified |
| Used 735,000¢ | row `used_price_cents` | Matches (52.5%) | source-verified |
| Lease 31,500¢/month | row `lease_cents_per_month`; `leaseMachineCostCents` `equipment-acquisition.ts:107` | Matches | source-verified |
| Zero-day lead | row `lead_time_days:0`; `equipmentLeadTimeDays` `machinery.ts:705-722` | Immediate delivery; used is also 0 | source-verified |
| Used arrives condition 58, 2,000 h | `USED_MACHINE_CONDITION` `machinery.ts:692`; `machinery.ts:1186-1200` | Matches | source-verified |
| Starting unit condition 60, 600,000¢ anchor | `equipment.json` `starting_fleet` | Matches | source-verified |
| Cash debited once | replay marker `machinery.ts:941-959`; `buyMachine(...,{cashAlreadyPosted:true})` | One posting; repeat replays | source-verified |
| Second buy of the same id refused | `duplicateEquipmentAcquisition` `machinery.ts:606-618` | Refused **only if** the id is not in the starting fleet; the chisel plow is in the starting fleet, so a second buy is allowed | source-verified |

## Findings

- **COMMON-01** (Low/Medium): `duplicateEquipmentAcquisition` short-circuits
  `false` when the equipment id is in `starting_fleet`
  (`machinery.ts:611-614`), so the agent can buy a second chisel plow and hold
  two units with the same `equipmentId`. Fix: compare against owned machines
  regardless of opening fleet, or allow duplicates deliberately and document
  it. Positive: a second buy of a starting-fleet id returns
  `DUPLICATE_EQUIPMENT`. Negative: buying a different implement still succeeds.
- **CAP-OBS resolved**: `equipmentCatalog` now projects `workingWidthM`,
  `workingSpeedKph` and `acresPerHour` (`machinery.ts:698-712`), contrary to the
  prompt's remaining-caveat list.
