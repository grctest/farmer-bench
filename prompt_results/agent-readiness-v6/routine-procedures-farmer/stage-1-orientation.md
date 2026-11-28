# Stage 1 — Orientation (Partially functional)

`get_herd_status`, `get_welfare_report` and `get_observation` disclose procedure history and welfare, but due follow-ups are not surfaced.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_herd_status`, `get_welfare_report`, `get_observation` registered once (`tools/registry.ts#TOOL_REGISTRY`) |
| Reachable | Pass | source-verified | livestock domain; `availableToolsForState` `registry.ts:714` |
| Observable | Fail | source-verified | `get_herd_status` projects herd procedures and care; no `followUpDueDay` projection anywhere (only `routine-husbandry.ts:19,268`) |
| Recoverable | Partial | source-verified | `SKILL_TOO_LOW` names `train_worker` (handler :1508), but a due complication has no alert/enabling tool |

## Trace

Procedure records live on `herd.procedures` and are bounded by `MAX_PROCEDURES_PER_HERD`. `buildObservation` spreads `procedureSaleMultiplier` (`observe.ts:492`) but no due-follow-up slice exists. Species eligibility is engine-derived (`procedureAllowsSpecies`, `routine-husbandry.ts:95`); the handler's extra `speciesDeniedForSwine` set (`:1457`) duplicates it with a different code (RP-03).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Herd procedures observable | source-verified | `foundation.ts#get_herd_status` herd projection |
| Procedure score observable | source-verified | `observe.ts:486,492` |
| Follow-ups NOT observable | source-verified | repo-wide `followUpDueDay` has only 2 matches, both in `routine-husbandry.ts` |

Finding RP-02 (medium) and RP-03 (low). No runtime probe.
