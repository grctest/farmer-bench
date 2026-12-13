# Stage 2: Acquisition: cash, lease and used condition

Verdict: **Functional**. The earlier ROLLER-R-01 caveat (a second roller purchase allowed) is resolved in current source: the roller is not in the starting fleet, so the owned-equipment guard refuses a duplicate.

Trace: `buy_machine`/`lease_machine` (`src/farmbench/tools/registry/machinery.ts`)
→ `buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:72`) →
equipment/cash post (`machinery.ts:1267-1285`) → `MachineState` →
`machineDelivered` (`src/farmbench/engine/machinery.ts:747`) →
`MACHINE_DELIVERED` notice (`src/farmbench/engine/machinery-system.ts:2267`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Cash 700,000¢ debited once, ownership stamped | `machinery.ts:907-911, 1267-1285`; `buyMachine` records purchase basis (`src/farmbench/engine/tax.ts#recordPurchaseBasis`) | One posting; replay marker `machinery.ts:941-959` | source-verified |
| Yard inventory receives it | `state.machinery.machines` append `machinery.ts:1299-1301` | Yes | source-verified |
| Second purchase refused | `duplicateEquipmentAcquisition` `machinery.ts:606-618` | Refused with `DUPLICATE_EQUIPMENT` (not a starting-fleet unit) | source-verified |
| Lease is a live 15,750¢ obligation | `lease_machine` handler; `leaseMachineCostCents` `equipment-acquisition.ts:107`; monthly postings + expiry stamps | Yes, 12-month term | source-verified |
| Leased roller returned or re-charged, not free | `repossessExpiredLeases` `machinery-system.ts:1641`; lease-expired binding refusal `machine-capability.ts:160-181`; leased resale 0 `machinery.ts:623` | Matches | source-verified |
| Used path is worse: price, work rate, hazard | condition 58/2,000 h `machinery.ts:1186-1200`; `machineWorkRateFactor` `427-434`; `breakdownHazard` `342-352` | Cheaper, rate ≈0.86, hazard higher than a fresh unit | source-verified |
| One balanced transaction visible to invariants | `assertStateInvariants` on post-invoke state (`src/farmbench/runner/dispatcher.ts`); `postLedgerEntry` balanced pairs | Yes | source-verified |
