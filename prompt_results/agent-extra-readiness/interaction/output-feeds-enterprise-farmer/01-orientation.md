# Stage 1 — Orientation

**Status: WORKS.** Lots, outputs and lineage are visible. *Evidence: source-verified.*

`lat.md/crop-operations.md#Value-added processing` and `#Specialty post-harvest` describe
the source→output transformation contract; `lat.md/enterprise-economics.md#Diversified
enterprises` describes the sinks. (committed-artifact)
`get_inventory` publishes raw lots (`tools/registry/observe.ts`); `Observation` now has
fields `capabilities`, `farmPlan` and `lineage` (`observe.ts:1743-1747`), with
`observationLineage` built at 2337 and attached at 2386/2543. Seed-1 opening probe had
no processed lots yet, so `lineage` was correctly absent. *source-verified.*

The previously reported "processing lineage not in Observation" finding is **now fixed**.
The agent can reconcile source→output in one view once a batch exists.
