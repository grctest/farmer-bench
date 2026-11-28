# Stage 1 — Tool exposure

**Status: WORKS.** The observe tool is registered, routed and callable at seed 1.
*Evidence: runtime-probed + source-verified.*

Seed-1 probe `invokeTool(session,'get_observation',{})` returned `ok:true` with
`noticeCount:0` and an empty `notices` list at opening. `get_observation` is registered in
`tools/registry/observe.ts#observeToolEntries` and routed by the dispatcher; the notice
slice is assembled by `observe-views.ts#buildObservationTail:2776` and attached in
`observe.ts#buildObservation:2551-2554`. *runtime-probed + source-verified.*

`lat.md/tools.md#Observations` promises notice volume is capped. (committed-artifact)
No defect at this stage.
