# Stage 1 — Orientation

## Stage verdict: Partially functional

`get_herd_status`, `get_welfare_report` and `get_observation` surface welfare/care and qualification-adjacent readouts, but procedure history and due follow-ups are not in those views.

## Scope

Verify procedure history, species eligibility, due follow-ups, operator qualifications and next actions are discoverable.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_herd_status` foundation `*`, `get_welfare_report` animal-care `*`, `get_observation` observe `*`, `get_hire_market`/`manage_workforce` for capability | source-verified |
| Provider schema/fallback/aliases | `herdId`/`herd_id`, read-only; `manage_workforce` keys `workerId`,`specialty`,`certification` | source-verified |
| Dispatcher validation | read-only gets callable at night | source-verified |
| Handler | `get_welfare_report` returns welfare score/band and `bcsTrend`; `get_herd_status` returns care-due reasons and condition | source-verified |
| Engine mutation | none for reads | source-verified |
| Scheduler/Night caller | `applyRoutineProcedure` appends records at action time (routine-husbandry.ts:224-236) | source-verified |
| Persisted state/invariants | `herd.procedures` bounded at 20 and validated by `assertStateInvariants`/invariants-extra (invariants-extra.ts:401) | source-verified |
| Observation | no `procedures` block or follow-up alert in `domainObservationAlerts` | source-verified |
| Ledger/NAV/scoring | welfare premium reads `welfareIndex`, not procedure records | source-verified |

## Positive path

An agent reads welfare score, BCS trend, care-due reasons and workforce capability before choosing a procedure.

## Negative/guard path

A due complication follow-up day is stored on the record but never alerted; no public read names the procedure history.

## Findings

- **RP-03 (Medium):** add `routineProcedureAlerts` in `src/farmbench/engine/routine-husbandry.ts` (reading `followUpDueDay`) spread into `src/farmbench/engine/observe.ts#buildObservation`, and a short `procedures` projection in `src/farmbench/tools/registry/foundation.ts#herdStatus`.

Source label: source-verified throughout. No runtime probe was run.
