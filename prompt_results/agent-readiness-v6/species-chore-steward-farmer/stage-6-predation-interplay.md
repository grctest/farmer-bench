# Stage 6 — Predation interplay

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does the separate `manage_predation` opt-in and `advancePredationNight` change risk only through persisted state, and does a chore automatically register or service predation controls?

## Trace

| Element | Value |
|---|---|
| Public tool | `manage_predation` (`src/farmbench/tools/registry/predation.ts#predationToolEntries`) |
| Engine | `src/farmbench/engine/predation.ts#registerPredation`, `#predationRisk`, `#advancePredationNight`, `#installPredatorControl`, `#predationAlerts`, `#assignedGuardianReduction` (268) |
| Guardian link | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` (602): 0.55 installed ceiling, 30-day freshness, 40% health floor reaching full at +30 points, fail-closed on poor yard siting; `assignedGuardianReduction` consumes the persisted walk stamp
| Does a chore register predation? | **No** - `manage_predation` is a separate opt-in; a walk only refreshes an *installed* control's condition
| Persisted state | predation records, controls, walk stamp
| Ledger/NAV | control install and predation losses post
| Invariant | `assertPredationState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
