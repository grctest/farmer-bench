# Orientation — solo DIY farmer

**Verdict: Fully functional for technical discovery — optional-advice flag missing (SOLO-05).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`, `get_profit_levers` | registries live | source-verified |
| Reachable | solo-required tools reachable without hired-worker predicates | live | source-verified |
| Observation | hours/fatigue/blockedCapabilities/queue/resume/next tools | `wellbeing-system.ts:434` payload | source-verified |
| crewHint | present at `observe.ts:2883` | no `optionalAdvice` flag (SOLO-05) | source-verified |
| Opportunities | `visibleProfitOpportunities`/`selectObservedOpportunities` | live | source-verified |

## Trace

The solo owner sees hours, fatigue, blocked capabilities, payable wall, queue state and next enabling tools without a crew view. The only gap is that `crewHint` reads like a prerequisite (SOLO-05).

## How to fix

Label `crewHint` entries `optionalAdvice: true` in `buildObservation`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — SOLO-05 remains open in current source. Current relevant symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
