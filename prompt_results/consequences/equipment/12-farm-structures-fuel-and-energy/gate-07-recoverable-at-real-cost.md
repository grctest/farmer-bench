# Gate 07 — Recoverable at real cost

Repair, protection, cleanup, refuel and generator service are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Structure repair | Bounded repair tool entry | src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries |
| Infra repair | Inspect/repair entries | src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries |
| Sandbagging | 25,000c priced protection | src/farmbench/engine/infrastructure-assets.ts#SANDBAGGING_COST_CENTS |
| Refuel | Delivery/refuel tool path | src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry |
| Leak settlement | Containment 850c/L + cleanup 1200c/L math | src/farmbench/engine/fuel-pricing.ts#fuelTankLeakSettlement |
| Fire cleanup | Once-per-fire cleanup | src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup |
| Greenhouse service | Fault debit 1,500c posts | src/farmbench/engine/greenhouse-climate.ts#GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS |
| Construction | Bounded rebuild gain | src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction |
| Storage entry gate | Authorized entry only | src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry |
| Combustion Night | Bounded Night combustion | src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight |

Verdict: Pass — recovery is priced and bounded; leak-ledger posting is the residual gap (see F-12-12).

Evidence class: source-verified
