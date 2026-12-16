# Stage 3 - Cutting and curing

Verdict: **Fully functional**.

Goal: schedule `mow_forage` then `rake_forage`, with work-order effects, seeded weather, Night cure and actionable blocked notices.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | single `manage_forage` (`src/farmbench/tools/registry-work-order-forage.ts:39`), `schedule` branch (`:53`), phase `M/A/E` | source-verified |
| Cut start | `forageFieldCutThisYear` (`src/farmbench/engine/forage.ts:345`), `forageCutBlockReason` (`:409`), `forageCutWindow` (`:1295`) | source-verified |
| Windrows | `projectForageWindrows` (`:637`) - standing forage becomes a curing windrow | source-verified |
| Completion | `applyForageWorkOrderCompletion` (`:1310`) called from the crop completion path (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`) | source-verified |
| Weather | seeded rain/moisture fields from the weather authority; rain pauses drying | source-verified |
| Night cure | `advanceForageNight` (`:773`) via the shared Night pass | source-verified |
| Blocked notices | `forageBaleBlockedNotice` (`:1256`), `isForageBaleBlockedResult` (`:1284`) with enabling tool | source-verified |

## Gate Results

All applicable gates pass: work orders bind resources, curing advances once per Night, and a blocked cut/bale names its reason.

No findings at this stage.
