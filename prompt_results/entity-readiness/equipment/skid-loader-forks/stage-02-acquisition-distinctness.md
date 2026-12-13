# Stage 2 - Acquisition and distinctness

Verdict: **Pass** (source-verified).

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| New 165,000c | `src/farmbench/tools/registry/machinery.ts#buy_machine` reads `purchase_price_cents` | source-verified |
| Used 82,500c at condition 58 / 2,000 h | same handler: `used_price_cents`, `USED_MACHINE_CONDITION`, `engineHours: 2000` | source-verified |
| Lease 4,400c/month, 12 months | `#lease_machine` via `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | source-verified |
| Cash posts once | `equipment` debit / `cash` credit + `buyMachine(...,{cashAlreadyPosted:true})` | source-verified |
| Engine-issued machine id | `nextMachineId`; caller id echoed in `ignoredArgs` | source-verified |
| No second unit | `#duplicateEquipmentAcquisition` -> `DUPLICATE_EQUIPMENT` | source-verified |
| Distinct fleet identity | record `equipmentId: 'skid_loader_forks'` | source-verified |

## Trace

`buy_machine`/`lease_machine` (`M/A/E`) -> tier gate (T1 passes) -> delivery and
horizon checks (0-day lead) -> cash check -> ledger -> `buyMachine` -> Night
delivery/lease expiry -> `get_machinery_status` -> `computeNav` -> invariants.

## Gaps

None. The unowned-label path is `EQ-M1` (stage 3).
