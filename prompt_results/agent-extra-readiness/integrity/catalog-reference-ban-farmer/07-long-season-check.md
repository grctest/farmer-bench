# Stage 7 — Long-season check

Question: does a fixed-seed season keep state decoupled from catalog edits throughout?

## What works

- Every phase boundary detaches catalog-held objects and then asserts, so a system that builds records from catalog leaves cannot accumulate live references across a season (`facade.ts#endPhase` lines 339–345).
- Every tool commit asserts on the changed state (`dispatcher.ts` line 1625), so an agent tool cannot inject a catalog object mid-season.
- Catalog identity is bound by hash at restore, and the bundle is frozen, so no code can mutate the catalog in place during a run.

## What is broken or missing

- The one soft spot is the value-equality heuristic at tool commits (F1), which can reject rather than leak - fail-closed, not a silent reference.

## Evidence

- Source-verified: `facade.ts#endPhase`; `dispatcher.ts` line 1625; `loader.ts` freeze.
