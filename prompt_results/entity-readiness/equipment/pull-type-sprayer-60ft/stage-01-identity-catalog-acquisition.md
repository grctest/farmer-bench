# Stage 1: Identity, catalog and acquisition

Verdict: **Functional**.

Trace: `buy_machine`/`lease_machine` → catalog row `sprayer_pull_60ft` →
`buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:72`) → equipment/cash
posting (`src/farmbench/tools/registry/machinery.ts:1267-1285`) → persisted
`MachineState` → `machineDelivered` → NAV in `scoreFarmRun`
(`src/farmbench/engine/scoring.ts:814-817`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Id `sprayer_pull_60ft`, name "Pull-type sprayer (60 ft)" | `src/farmbench/catalog/data/equipment.json`; `parseEquipmentCatalog` `src/farmbench/catalog/equipment.ts:191` | Exactly one row; duplicate ids rejected (`equipment.ts:197-204`) | source-verified |
| Sprayer T1 implement with `spray` | `EQUIPMENT_OPERATIONS` `equipment.ts:8`; row `kind:"sprayer"`, `tier:"T1"`, `mount:"tractor"`, `capabilities:["spray"]` | Matches | source-verified |
| New 2,200,000¢ | row `purchase_price_cents`; charged `machinery.ts:907-911` | Matches | source-verified |
| Used 1,155,000¢ | row `used_price_cents`; `machinery.ts:906-911` | Matches (52.5% of new) | source-verified |
| Lease 49,500¢/month | row `lease_cents_per_month`; `leaseMachineCostCents` `equipment-acquisition.ts:107` | Matches | source-verified |
| 7-day lead | row `lead_time_days:7`; `equipmentLeadTimeDays` `src/farmbench/engine/machinery.ts:705-722` | Used listings are immediate (`machinery.ts:910`) | source-verified |
| Used arrives condition 58, 2,000 h | `USED_MACHINE_CONDITION` `machinery.ts:692`; `machinery.ts:1186-1200` | Matches | source-verified |
| Starting fleet unit condition 60, 800,000¢ resale anchor | `equipment.json` `starting_fleet`; scenario fleet construction | Matches | source-verified |
| Cash debited once, idempotent | `machinery.ts:941-959` replay marker; `duplicateEquipmentAcquisition`; `buyMachine(...,{cashAlreadyPosted:true})` | One posting; repeat replays | source-verified |
| Activation only after lead time | `machineDelivered` `machinery.ts:747`; capability gate `machine-capability.ts:190-205`; `MACHINE_DELIVERED` notice `machinery-system.ts:2267` | Matches | source-verified |
| Lease return is real | `repossessExpiredLeases` `machinery-system.ts:1641`; lease-expired refusal `machine-capability.ts:160-181` | Removed at expiry; no NAV | source-verified |

## Notes

- T1 means no `equipment_training` tier gate; the 75 hp tractor is available in
  the starting fleet (`utility_tractor_75`).
