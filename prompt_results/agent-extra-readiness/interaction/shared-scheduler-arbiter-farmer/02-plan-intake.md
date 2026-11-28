# Stage 2 — Plan intake

Does a whole-farm plan convert enterprise intentions into real queued orders with priority and enterprise identity?

## Intent (docs)

`lat.md/runner-scripts.md#Whole-farm planning and budgeting`: one plan feeds many enterprises into one shared queue.

## Source-verified

- `src/farmbench/engine/farm-plan.ts#latestFarmPlan` reads the persisted plan; `buildObservation` now publishes an optional `farmPlan` slice (commit `b22a8a34`, `observe.ts:1743,2542`). **[source-verified] [committed-artifact]**
- `work-orders.ts#queueWorkOrder:499-517` validates a non-empty `enterpriseId` when supplied, defaults it to `fieldId`, and persists `priority`, bindings and `status:'queued'`. **[source-verified]**
- Crop-work tools either bind a machine/operator or queue a real order through `registry-work-order-activation.ts#activateOperationWorkOrder`. **[source-verified]**

## Verdict

**Works.** Plan-derived intentions become real queued orders. No finding on this stage.
