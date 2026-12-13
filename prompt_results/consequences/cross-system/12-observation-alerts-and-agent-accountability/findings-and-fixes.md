# Findings and fixes

Severity-ranked. All **source-verified**; none runtime-probed. Ids are state-derived.

Counts: **2 Medium, 1 Low.**

## F12-01 (Medium) The forced-liquidation window alert advertises `sell_spot`, which is blocked once the run is bankrupt, and covers only crop sales

- Exact source: `src/farmbench/engine/scoring.ts#forcedWindowDeadline` (1859-1906), `enablingTool: 'sell_spot'` at 1904; published by `src/farmbench/engine/observe.ts:3591`. Blocking: `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` (only `reflect` and `get_*` reads are admitted after termination), applied by `invokeToolCore`.
- Caller chain: `buildObservation` → `forcedWindowDeadline(state)` → deadline with haircut gap over the whole NAV; agent reads it → `sell_spot` → dispatcher refuses with the bankruptcy guard once `bankruptcyReason(state) !== null` (the `imminent` branch is still callable).
- Persisted before/after: no state change from the read; the deadline is `severity: 'high'` exactly when a terminal reason exists, i.e. when its own tool is not callable.
- Ledger effect: none from the alert; the missed window means terminal settlement uses the forced basis (haircut loss).
- Why it matters: the alert is the last-window accountability surface, and in its most severe state it points at a dead action. It also names a crop-only sale for a gap that includes machinery, structures and livestock, which `sell_spot` cannot liquidate.
- Exact fix: point at a read that works post-termination (`get_insolvency_status`) plus a pre-bankruptcy mutation path (`sell_spot`, `sell_machine`, `sell_livestock_product`/`cull_livestock`) chosen by what the haircut gap contains; keep severity but add `actionable: false` once terminated.
- Positive regression: before bankruptcy (imminent branch), the alert names a callable tool and `sell_spot` succeeds.
- Negative regression: once `bankruptcyReason` is non-null, the alert's enabling tool resolves to a registered **read** and no mutation is advertised; the dispatcher guard and the alert agree.

## F12-02 (Medium) `delayed` observability withholds active alerts without disclosing that alerts were withheld

- Exact source: `src/farmbench/runner/observability.ts#applyObservability` (213-239): `alerts: observation.alerts.filter(alert => alert.expiresAtTick === undefined || alert.expiresAtTick <= observation.tick)`, while `observability.notes` mentions only postings/events and notices.
- Caller chain: `get_observation` / `buildDayPrompt` → `applyObservability(rawObservation, {level:'delayed'})` → alerts with a future expiry are removed. `buildDayPrompt` computes `unobservableCriticalAlerts` for its own window metadata (`prompt.ts:536-553`) but that metadata is not part of the agent-visible observation.
- Persisted before/after: no state field changes; an active critical alert (e.g., a withdrawal or HPAI control-zone alert carrying `expiresAtTick`) is present in `rawObservation` and absent from the delayed view, with no marker in the view.
- Ledger effect: none directly; the agent may miss the last window and incur the underlying liability.
- Why it matters: the fidelity level is allowed to hide data, but the contract requires disclosure of what is hidden (the `missing` level publishes an omitted count; the `delayed` level does not for alerts).
- Exact fix: add a third note with the withheld alert count (and critical ids/enabling tools, bounded) to the delayed `observability` report, or keep critical alerts and delay only their detail. Reuse the `unobservableCriticalAlerts` computation inside `applyObservability` rather than only in the prompt.
- Positive regression: at `full`, the observation is unchanged and no note is added.
- Negative regression: at `delayed`, an active critical alert with a future expiry is either retained or counted in a `withheldAlerts` field with its enabling tool, and the note says alerts were withheld.

## F12-03 (Low) Two published authorities have no live caller

- Exact source: `src/farmbench/engine/observe.ts#buildBriefing` (4000-4005) is a pure alias of `buildObservation` with no caller anywhere in `src/farmbench`; `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict` (139-146) is the fail-closed validator but is never called (observation paths use the pass-through `validateRegisteredToolReference`).
- Caller chain: none. Boot-time `assertRegisteredToolsInstalled` (called from `tools/registry.ts` and `runner/dispatcher.ts`) is what makes the non-strict path safe in a live session.
- Persisted before/after: none.
- Why it matters: the prompt cites both as observation authorities; a helper with no caller is not an implemented disclosure path. The safety property currently rests on the boot assertion, not on the strict validator.
- Exact fix: either wire `validateRegisteredToolReferenceStrict` into the session/observation boundary (or delete it and document the boot assertion as the sole authority), and remove `buildBriefing` or route its callers through it.
- Positive regression: the chosen authority has at least one live caller and its tests exercise it.
- Negative regression: a persisted unregistered reference is flagged `UNKNOWN_TOOL` by the live path, not only by an uncalled helper.

## Resolved since prior audit

The previous run's report files in this folder were replaced without being carried forward as truth (batch rule). No prior finding is claimed resolved or still-open here; each finding was re-derived from current source. Symbol-level guards confirmed live in this pass: `assertRegisteredToolsInstalled` (`tools/registry.ts`, `runner/dispatcher.ts`), `selectPromptAlerts` and `truncatePromptToFloor` (inside `providers/prompt.ts`), `boundToolResultData` (`runner/dispatcher.ts`), and `uniqueNoticeId` (many engine writers).
