# Gate 2 — Immediate and stateful

Verdict: **Partially verified**.

| Trigger | First persisted mutation | Symbol | Evidence |
|---|---|---|---|
| Construct | asset condition gain, work-order complete, `lastConstructWorkOrderId`/`lastConstructMachineId` | `applyInfrastructureConstruction` (`engine/infrastructure-assets.ts`), `repair_structure` precondition (`tools/registry/machinery-repair.ts:430`) | source-verified |
| Inspect | asset condition/failed flag | `inspectInfrastructureAsset` (`tools/registry/infrastructure.ts:227`) | source-verified |
| Repair asset | asset condition 100, cash | `repairInfrastructureAsset` (`:341`) | source-verified |
| Overload | wear uplift on machine | `loaderOverloadWearUpliftPct` (`application-constraints.ts:2063`) | source-verified (symbol) |

Attachment/loader wear and fuel mutations are persisted on `MachineState`, but the exact construct-completion mutation was not read line-by-line.
