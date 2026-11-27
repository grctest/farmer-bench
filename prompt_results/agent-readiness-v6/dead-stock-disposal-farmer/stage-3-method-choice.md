# Stage 3 — Method choice (partially functional)

Two real disposal handlers exist with different method vocabularies; both record state and price a method, but only the care-ledger path clears the clock that compounding reads.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `husbandry_task` (`animal-care.ts:300`) accepts `task=dispose` with `renderer|compost` (:584-595); `manage_predation action=dispose` accepts `render|compost|bury` (`predation.ts:98-108`) |
| Reachable | Pass | source-verified | `husbandry_task` requires `state.livestock.length > 0` + livestock prerequisite; `manage_predation` requires predation registration for the herd |
| Executed | Pass | source-verified | `chooseDisposalMethod` `src/farmbench/engine/predation.ts:519`; care handler writes `task:'dispose'` to `herd.care.recentTasks` |
| Effective | Pass | source-verified | `DISPOSAL_METHODS` `predation.ts:130`: render 1800c / 0.85 predation / 0.75 disease; compost 400c / 0.9 / 0.85; bury cost 0 / 1 / 1 (lat.md) |
| Observable | Partial | source-verified | handler returns `costCents` and `economics` table; method not projected into observation |
| Settled | Pass | source-verified | method costs posted through each handler's ledger path |
| Repeatable | Pass | source-verified | deterministic method table |

## Trace

`husbandry_task` dispose validates `method ∈ {renderer, compost}`; it computes `deathOrdinals` and prior `disposeOrdinals`, calls `disposalClock`, and stamps the current task as the disposal (the comment at `animal-care.ts:601` notes "Prior disposals only: the current task is the disposal itself"). `manage_predation` dispose validates `method ∈ {render, compost, bury}` and calls `chooseDisposalMethod(state, herdId, method)`, returning `costCents` and the full `DISPOSAL_METHODS` row. `predationIntroductionMultiplier` (`predation.ts:718`) reads the persisted method to scale disease exposure.

**Parity gap:** the two vocabularies (`renderer` vs `render`) and the two completion records (care task vs predation disposal) are not unified. A `manage_predation` disposal does not write a `dispose` care task, so `staleDisposalClock` will not see it.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Two vocabularies | source-verified | `animal-care.ts:584-595`; `predation.ts:98-108` |
| Method cost/risk table | source-verified | `predation.ts#DISPOSAL_METHODS` :130 |
| Only care task clears the clock | source-verified | `livestock-husbandry.ts#staleDisposalClock` filters `care.recentTasks` task `dispose` |

Finding: DS-01. No runtime probe.
