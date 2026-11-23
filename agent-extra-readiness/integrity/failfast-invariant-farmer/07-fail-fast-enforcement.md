# Stage 7 — Fail-fast enforcement

## Question

Does a violated invariant abort the commit and produce an observable error rather than a logged notice?

## Intended contract (docs)

`lat.md/invariants.md` (line 5): "corruption fail fast". `lat.md/error-model.md#Error taxonomy` (lines 7–11) distinguishes domain rejections, agent input errors, provider failures, and harness faults; lines 13–19 define canonical tool result codes and `toolStatusForCode` mapping to `ok`/`queued`/`partial`/`rejected`/`error`. `lat.md/error-model.md#Validation boundaries` (lines 27–31): "Boundary failures become explicit rejections, never partial state."

## Observed result (fixed-seed probe)

A seed-1 session's state was made domain-invalid by adding 1 cent to `finance.cashCents` (ledger cash no longer reconciles). Then:

1. `invokeTool(session, 'set_tillage_system', {fieldId:'F-001', tillageSystem:'no_till'})` → **`ok: true`, code `OK`**; `stateStillInvalidAfterToolCommit: true`.
2. `invokeTool(session, 'end_phase', {})` at tick 0, phase `morning` → **the promise threw** `TypeError: ledger cash must equal the finance cash balance` (`stepsUntilThrow: 0`, `lastAttemptedAt: {phase:'morning', tick:0}`). The mutation was aborted, but not through a tool envelope.
3. With `createRun({seed:'1', validateAlways:true})`, the same corruption threw the identical `TypeError` on the very first `end_phase`, before any tick advanced (`finalClock.ticks: 0`).

No `INVARIANT_VIOLATION` code exists in `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, and `farmbench --help` exposes no invariant-check command.

## Interpretation

- **Commit is not fail-fast.** Stage 2 showed the dispatcher has no hub call after `tool.invoke`; the invalid state is accepted with `ok: true`. The agent receives no rejection at the mutation boundary, contradicting `lat.md/error-model.md#Validation boundaries`.
- **The tick does abort**, but via an incidental call: with standard systems, `src/farmbench/engine/scheduler/index.ts#runScheduler:682` hits the hub on the first tick (stage 3). The `TypeError` originates in `src/farmbench/engine/state/invariants.ts#assertLedger:697-711`.
- **The failure escapes as an uncaught exception, not a typed rejection.** `src/farmbench/runner/dispatcher.ts#invokeToolCore` wraps only `tool.invoke` in try/catch (lines 1307–1336); the phase advancement at line 1421 (and sleep at 1395) is outside it, and `invokeToolInternal:851` calls `invokeToolCore` with no catch. So the agent sees a rejected promise / crash rather than `rejected` status with an error code, and no transcript `error_code` is recorded for that call. `classifyToolError` and the harness-fault path are bypassed.
- Advisory-only paths remain: `src/farmbench/engine/advisories.ts#advisorAdvice` grades standing, and `lat.md/engine-support.md#Advisories and evidence` explicitly describes evidence rows as having "no NAV effect" — those are legitimate notices, not gates, but the docs never distinguish them from the hub's fail-fast guarantee at the agent surface.

## What works

- A violated invariant does stop the season rather than being logged and ignored: both default and `validateAlways` runs aborted before producing a new committed tick.
- `assertStateInvariants` throws a specific message naming the failed rule (`ledger cash must equal the finance cash balance`), which is enough to build a typed rejection.

## Fix

1. Add `INVARIANT_VIOLATION` to `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` and map it to `rejected` in `src/farmbench/tools/registry-types.ts#toolStatusForCode`.
2. In `invokeToolCore`, (a) gate the post-handler state at line 1368 (stage 2 fix) and (b) extend the try/catch to cover `advanceInteractivePhase` (1421) and `advanceSleepDays` (1395). On an invariant `TypeError`, return `rejectedToolEnvelope(session, 'INVARIANT_VIOLATION', {tool, message, phase, tick})` and leave `session.run` unchanged. Do not classify this as a harness fault; reserve `HARNESS_ERROR` for non-invariant programming faults.
3. Update `lat.md/error-model.md#Tool result codes` and `#Validation boundaries` with the new code and the guaranteed rejection-on-invalid-mutation behavior; add a seed-1 test asserting `ok:false`, `code:'INVARIANT_VIOLATION'`, `status:'rejected'`, and unchanged state.

## Evidence citations

`lat.md/invariants.md:5`; `lat.md/error-model.md#Error taxonomy:7-11`, `#Tool result codes:13-19`, `#Validation boundaries:27-31`; `src/farmbench/engine/state/invariants.ts#assertLedger:697-711`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1307-1336,1368,1395,1421`, `#invokeToolInternal:851`; `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`; seed-1 probe fields `failFastDefault.*`, `failFastValidateAlways.*`.
