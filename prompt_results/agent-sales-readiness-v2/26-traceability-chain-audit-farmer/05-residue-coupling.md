# Stage 5 — Residue coupling

Question: call `residueTestOutcome` through the public sale surface; does lineage affect the outcome?

## What works

- **source-verified** `residueTestOutcome` (`src/farmbench/engine/food-safety.ts:199`) raises
  foreign-matter risk from `BASELINE_FOREIGN_MATTER_RISK` (0) to `UNTRACEABLE_FOREIGN_MATTER_RISK`
  (0.2) when the caller passes `traceable: false` (`food-safety.ts:191-192,223-226`).
- **source-verified** The draw is seeded on a stable coordinate
  (`productId:lotId`) so the same lot re-rolls identically (`food-safety.ts:227-235`).
- **source-verified** A persisted result replays instead of re-rolling (`food-safety.ts:210`).
- **source-verified** The public surface that passes `traceable` is the residue-lab tool
  (`src/farmbench/tools/registry/food-safety-residue-lab.ts:129-136`), plus the quotes/w3 read
  projections.

## What is broken

- **source-verified** The ordinary livestock product sale does not call `residueTestOutcome`; it
  only pre-gates untraceable lots (`registry-livestock-sales.ts:743`). The residue draw lives in the
  separate lab tool, so lineage affects the residue outcome only if the agent chooses to run the
  lab test. The prompt's "public sale surface" coupling is therefore indirect.
- **source-verified** The foreign-matter delta is a probability weight, not a displayed risk: the
  tool result exposes the outcome, not that lineage changed it.

Fix: pass `traceable` from the settled lot into the sale-time residue draw (or state in the lab result which risk term lineage changed).
