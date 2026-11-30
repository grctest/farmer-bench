# Gate 01 — Triggerable and reachable

Every listed damage and its recovery action are reachable through a public tool, Night pass, or persisted state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Treatment tool | parasite and health treatments via registry | src/farmbench/tools/livestock/registry-livestock-parasites.ts |
| Treatment record | course persisted with withdrawal clock | src/farmbench/engine/livestock-health.ts#recordTreatment |
| Cleanup tool | sprayer hygiene reachable per machine | src/farmbench/tools/registry/sprayer-hygiene.ts |
| Repair tool | public repair with quote validation | src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries |
| Drying read | drying estimate reachable for lots | src/farmbench/tools/registry/storage.ts |
| Replant path | field completion resumes stands | src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion |
| Cull path | head removal via sale registry | src/farmbench/tools/livestock/registry-livestock-sales.ts |
| Block path | perennial removal via blocks registry | src/farmbench/tools/registry/perennial-blocks.ts |
| Disposal path | render, compost, or bury options | src/farmbench/engine/predation.ts#chooseDisposalMethod |
| Night caller | husbandry and finance nights settle recovery | src/farmbench/engine/finance-system.ts#createFinanceSystem |

Verdict: Pass

Evidence class: source-verified
