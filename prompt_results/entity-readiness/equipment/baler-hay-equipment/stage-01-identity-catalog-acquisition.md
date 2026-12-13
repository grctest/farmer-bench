# Stage 1: Identity, catalog and acquisition

Verdict: **Functional**.

Trace: `buy_machine`/`lease_machine` → catalog row `baler_hay_equipment` →
`buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:72`) →
equipment/cash posting (`src/farmbench/tools/registry/machinery.ts:1267-1285`) →
`MachineState` → `machineDelivered` (`src/farmbench/engine/machinery.ts:747`) →
`MACHINE_DELIVERED` notice (`src/farmbench/engine/machinery-system.ts:2267`) →
NAV (`src/farmbench/engine/scoring.ts:814-817`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Id/name/kind | `src/farmbench/catalog/data/equipment.json`; `parseEquipmentCatalog` `src/farmbench/catalog/equipment.ts:191` | One row: baler, T1, tractor mount | source-verified |
| Both bale operations | row `capabilities:["bale_straw","bale_forage"]`; `EQUIPMENT_OPERATIONS` `equipment.ts:8` | Both present in the closed operation union | source-verified |
| Operations are distinct, not aliases | `src/farmbench/tools/registry-work-order-forage.ts:31` (`mow_forage`,`rake_forage`,`bale_forage`), `registry-work-orders.ts:732-770` (`bale_forage` needs a forage plan; `bale_straw` needs a haul-grain context) | Separate effect kinds and separate refusals | source-verified |
| New 3,500,000¢ | row `purchase_price_cents`; `machinery.ts:907-911` | Matches | source-verified |
| Used 1,837,500¢ | row `used_price_cents` | Matches (52.5%) | source-verified |
| Lease 78,750¢/month | row; `leaseMachineCostCents` `equipment-acquisition.ts:107` | Matches | source-verified |
| 7-day lead | row `lead_time_days:7`; `equipmentLeadTimeDays` `machinery.ts:705-722` | New waits; used immediate | source-verified |
| Used condition 58, 2,000 h | `USED_MACHINE_CONDITION` `machinery.ts:692`; `1186-1200` | Matches | source-verified |
| Cash once, idempotent | replay marker `machinery.ts:941-959`; `buyMachine(...,{cashAlreadyPosted:true})` | One posting | source-verified |

## Notes

- Not in the starting fleet, so a second buy of this id is refused by
  `duplicateEquipmentAcquisition` (`machinery.ts:606-618`).
