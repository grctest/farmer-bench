# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Late-season failures are reachable through public tools: tillage/planting (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`), spray/weeds (`src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`), perennial care (`src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`), leases and credit (`src/farmbench/tools/registry/leases.ts`, `#finance-credit.ts`), herd care/movement (`src/farmbench/tools/livestock/*`), storage/drying (`src/farmbench/engine/drying.ts#dryGrainLot`).
- Boundary crossing is a normal clock advance: `src/farmbench/engine/clock.ts#advancePhase` rolls day 365 into the next `yearIndex` (committed-artifact, `lat.md/simulation.md`); `src/farmbench/engine/facade.ts#endPhase` -> `src/farmbench/engine/tick.ts#runTick`.
- No scenario needs an invented mechanic.
