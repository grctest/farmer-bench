# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Origin failures are reachable through registered tools: livestock purchase/movement (`src/farmbench/tools/livestock/registry-livestock-sales.ts`), spray (`src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`), irrigation (`src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`), manure/material transfer (`src/farmbench/tools/livestock/registry-livestock.ts` -> `src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure`), machine work (`src/farmbench/engine/machinery.ts#applyMachineWear`), weed/soil passes (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`).
- Night systems advance the cascade regardless: `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/systems.ts#createStandardSystems`.
- Registry admission: `src/farmbench/tools/registry.ts#availableToolsForState`.

Every hop below starts from a public action or a Night path, not narrative adjacency.
