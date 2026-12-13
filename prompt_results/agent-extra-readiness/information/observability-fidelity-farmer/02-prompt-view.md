# Stage 2 — Prompt view

Does `applyObservability` change only the prompt view and leave canonical state untouched?

**Yes.** `applyObservability(observation, options)` (`runner/observability.ts:185`) takes an
`Observation` value, never `FarmState`. `full` returns the input unchanged; `noisy` maps
fields/herds into new objects and appends an ambiguous alert; `delayed` filters notices and
alerts and replaces `activity.postings`/`activity.events` with empty arrays; `missing`
filters four record groups and republishes some counts. All branches use spread/map/filter
on the input, and `noise`/`unitDraw` hash a string key (`canonicalHash`), so the transform
is deterministic and side-effect free.

## Live caller chain

1. `providers/prompt.ts#buildDayPrompt` (line 532): `rawObservation` comes from
   `cachedObservation(session.run.state, …)`, then `applyObservability(rawObservation, {level, seed})`.
   The result is only used to render the prompt body and tool list in `render(...)`.
2. `runner/dispatcher-transcript.ts#observationWithSessionContext` (line 91): wraps
   `get_observation` data with today's transcript, applies the transform, stores the
   projected view in `LAST_PROJECTED_OBSERVATION`, and returns it (or a delta of it).
3. `runner/play.ts#playBriefing` (line 179) uses the sibling `applyAgentObservability` for
   the human play surface, not `applyObservability`.

No caller passes the result back into a handler, `run.state`, the ledger or the scheduler.
`cachedObservation` may return a shared object, but `full` is only ever spread into a new
object downstream (`observationForPrompt = {...observation, alerts: …}`), and the other
levels already return copies, so the cached observation is never mutated.

## Prompt-window metadata

`buildDayPrompt` additionally diffs raw versus projected alerts and records
`unobservableCriticalAlerts` (id, severity, enablingTool, deadlineDay, `presentInPrompt:false`)
on the `PromptWindow` (`providers/prompt.ts:537-553`, `providers/prompt.ts:929-931`). This is
returned telemetry for accountability; it is **not** inserted into the prompt text, so it does
not hand the agent hidden canonical truth. It does mean a consumer of the window can see the
hidden ids at reduced fidelity, which is intended evidence, not a leak to the model.

## Defect in this stage

`delayed` filters alerts with `expiresAtTick === undefined || expiresAtTick <= tick`
(`runner/observability.ts:226-230`): alerts that expire in the future are hidden while
already-expired ones and never-expiring ones stay visible. That is a semantic inversion for
an agent: live, actionable alarms disappear and stale ones remain. See findings F1/F9.

**Runtime not re-probed.**
