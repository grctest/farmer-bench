# Stage 2: Acquisition: cash, lease and used condition

Verdict: **Functional**.

Trace: `buy_machine`/`lease_machine` → `buyMachine`
(`src/farmbench/engine/equipment-acquisition.ts:72`) → equipment/cash post
(`src/farmbench/tools/registry/machinery.ts:1267-1285`) → `MachineState` →
`machineDelivered` (`src/farmbench/engine/machinery.ts:747`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Debits 1,200,000¢ exactly once | `machinery.ts:907-911, 1267-1285`; replay marker `941-959` | One posting | source-verified |
| Unique mulcher in the yard | `nextMachineId` allocates from persisted ids; `state.machinery.machines` append `1299-1301` | Yes; duplicate buy refused (`duplicateEquipmentAcquisition` `606-618`, not a starting-fleet id) | source-verified |
| Lease charges 27,000¢ through the ledger, zero lead | `lease_machine` handler; `leaseMachineCostCents` `equipment-acquisition.ts:107`; expiry stamps | Yes, 12-month term | source-verified |
| Lease never grants free capacity | `repossessExpiredLeases` `machinery-system.ts:1641`; lease-expired refusal `machine-capability.ts:160-181`; leased resale 0 `machinery.ts:623` | Matches | source-verified |
| Used path is worse: price, rate, hazard | condition 58/2,000 h `machinery.ts:1186-1200`; `machineWorkRateFactor` `427-434`; `breakdownHazard` `342-352` | Cheaper, rate ≈0.86, higher hazard | source-verified |
| Balanced transaction visible to invariants | `postLedgerEntry` pairs; `assertStateInvariants` post-invoke (`src/farmbench/runner/dispatcher.ts`) | Yes | source-verified |
