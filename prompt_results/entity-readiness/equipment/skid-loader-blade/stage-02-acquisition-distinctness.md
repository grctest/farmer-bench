# Stage 2 - Acquisition and distinctness

Verdict: **Pass** (source-verified). The buy/lease tools read the blade's own
catalog prices; a used unit mints at condition 58 / 2,000 hours; machine ids are
engine-issued; and a second unit of the same equipment is refused.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| New purchase 180,000c | `src/farmbench/tools/registry/machinery.ts#buy_machine` reads `purchase_price_cents` | source-verified |
| Used purchase 90,000c at condition 58 / 2,000 h | same handler: `used_price_cents`, `USED_MACHINE_CONDITION`, `engineHours: 2000` | source-verified |
| Lease 4,800c/month for 12 months | `#lease_machine` reads `lease_cents_per_month` via `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | source-verified |
| Cash posts once, ledger-backed | purchase: `equipment` debit / `cash` credit then `buyMachine(..., {cashAlreadyPosted:true})` | source-verified |
| Caller machine id ignored | `nextMachineId`; caller id echoed in `ignoredArgs` | source-verified |
| Second unit refused | `#duplicateEquipmentAcquisition` -> `DUPLICATE_EQUIPMENT` (blade is not in the opening fleet) | source-verified |
| Distinct from the loader | fleet record `equipmentId: 'skid_loader_blade'`; nothing rewrites the loader record | source-verified |

## Trace

`buy_machine`/`lease_machine` (`M/A/E`) -> tier gate `machineTierAllowedFor`
(T1 passes) -> 0-day lead and horizon checks -> cash check -> ledger posting ->
`buyMachine` appends the record and records tax basis. Night/scheduler:
delivered immediately; leased records carry expiry and are barred from sale and
auction. Observation: `get_machinery_status`. NAV: `computeNav` counts the
record at `resaleValueCents` (leased = 0). Invariants: unique machine ids.

## Gaps

None for acquisition. The unowned-label configuration path is `EQ-M1` in stage 3.
