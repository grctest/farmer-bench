# Stage 1: Identity, catalog and acquisition

Verdict: **Functional**.

Trace: `buy_machine`/`lease_machine` (machinery domain) → catalog row
`planter_16row` → `machineTierAllowedFor` → `buyMachine` / lease handler →
`applyEffects` equipment/cash posting → persisted `MachineState` in
`state.machinery.machines` → `machineDelivered` gates binding →
`MACHINE_DELIVERED` Night notice → NAV through `scoreFarmRun`.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Catalog id `planter_16row`, name "Planter (16-row)" | `src/farmbench/catalog/data/equipment.json`; `parseEquipmentCatalog` `src/farmbench/catalog/equipment.ts:191` | Exactly one row; duplicate ids rejected at `equipment.ts:197-204` | source-verified |
| Planter T2 implement with `plant` | `EQUIPMENT_OPERATIONS` `equipment.ts:8`; row `capabilities:["plant"]`, `tier:"T2"`, `kind:"planter"`, `mount:"tractor"` | Matches | source-verified |
| New price 6,500,000¢ | row `purchase_price_cents`; charged at `src/farmbench/tools/registry/machinery.ts:907-911` | Matches | source-verified |
| Used price 3,412,500¢ | row `used_price_cents`; `machinery.ts:906-911` | Matches (52.5% of new) | source-verified |
| Lease 146,250¢/month | row `lease_cents_per_month`; `leaseMachineCostCents` `src/farmbench/engine/equipment-acquisition.ts:107` | Matches | source-verified |
| 21-day lead for new | row `lead_time_days:21`; `equipmentLeadTimeDays` `src/farmbench/engine/machinery.ts:705` | 21; used is 0 days (`machinery.ts:910`) | source-verified |
| Used arrives condition 58, 2,000 h | `USED_MACHINE_CONDITION` `machinery.ts:692`; `machinery.ts:1186-1200` | condition 58, engineHours 2000, lastServiceEngineHours 2000 | source-verified |
| T2 admission only when qualified | `machineTierAllowedFor` `equipment-acquisition.ts:48`; refusals `TIER_NOT_QUALIFIED` at `machinery.ts:870`, `machinery.ts:1711` | Needs `equipment_training` certification or a persisted tier stamp | source-verified |
| Cash debited once | `applyEffects` equipment/cash post `machinery.ts:1267-1285`; `buyMachine(...,{cashAlreadyPosted:true})` `equipment-acquisition.ts:72`; replay marker `machinery.ts:941-959`; `duplicateEquipmentAcquisition` | One posting; repeat order replays as `idempotentReplay` | source-verified |
| Used listing immediate, new waits | `machinery.ts:910`, `availableYearIndex/availableDay` `machinery.ts:1246-1252`; `machineDelivered` `machinery.ts:747`; delivery notice `src/farmbench/engine/machinery-system.ts:2267` | Matches; a lead past day 365 is refused `LEAD_TIME_EXCEEDS_HORIZON` (`machinery.ts:975-988`) | source-verified |
| Lease never becomes free asset | `lease_machine` expiry stamps; `repossessExpiredLeases` `machinery-system.ts:1641`; capability refusal `src/farmbench/engine/scheduler/machine-capability.ts:160-181` | Expired lease is refused for binding and removed at Night | source-verified |

## Notes

- The 150 hp tractor is itself T2 (`row_crop_tractor_150`), so the same
  `equipment_training` gate applies to both units.
- No runtime purchase was executed; cash arithmetic is source-derived.
