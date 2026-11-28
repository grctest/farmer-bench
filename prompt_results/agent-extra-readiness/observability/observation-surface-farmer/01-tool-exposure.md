# Stage 1 — Tool exposure

**Status: WORKS.** The observe tool is registered, routed and callable at seed 1.
*Evidence: runtime-probed + source-verified.*

`src/farmbench/engine/observe.ts#buildObservation` (2377) is the single projection;
`tools/registry/observe.ts#observeToolEntries` registers `get_observation`, and the
dispatcher routes it. Seed-1 probe `invokeTool(session,'get_observation',{})` returned
`ok:true` with 50+ keys including `domains`, `capabilities`, `fields`, `herds`,
`notices`, `opportunities`, `cashFlow`, `readiness`, `pendingInputs`. *runtime-probed.*

`lat.md/tools.md#Observations` promises these compact views. (committed-artifact)
No defect at this stage.
