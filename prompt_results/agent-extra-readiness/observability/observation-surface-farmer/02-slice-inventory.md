# Stage 2 — Slice inventory

**Status: PARTIAL.** Most actionable state reaches the view; three categories are thin.
*Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/observe.ts#Observation:1729-1838` enumerates fields including
`domains`, `capabilities`, `farmPlan`, `lineage`, `capacity`, `cashFlow`, `notices`,
`pendingInputs`, `storage`, `fields`, `herds`, `apiary`, `ponds`. `buildObservation`
populates them at 2516-2596. Seed-1 probe returned all of these keys. *source-verified +
runtime-probed.*

Gaps: `pendingInputs` entries have no enabling tool (stage 4), readiness items have no
enabling tool (stage 3), and machinery/bees/manure have no first-class slice (stage 5).
Previously reported absences of `farmPlan`, `capabilities` and `lineage` are **now fixed**
(`observe.ts:1743-1747`, populated 2385-2386, 2541-2543).
