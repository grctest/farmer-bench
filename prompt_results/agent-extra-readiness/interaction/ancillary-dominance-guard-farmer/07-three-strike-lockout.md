# Stage 7 — Three-strike lockout

## Question

Do repeated capped calls wrongly accumulate strikes and lock the agent out of ancillary tools, and does the three-strike machinery work for genuine rejections?

## Intended contract (docs)

`lat.md/tools.md#Observations:19-24` states "Phase-lock rejections report `lockedUntilPhase` so an agent knows a 3-strike call lock clears at the next phase." `lat.md/error-model.md#Tool result codes:13-19` and `lat.md/runner-internals.md#Guards, limits, and validation:19-23` describe guard rejections that are retriable within the round budget. `lat.md/testing-readiness.md#Guard coverage:7-11` lists 3-strike phase locks with `lockedUntilPhase` among the guards that hold. A capped call is `OK`, so it must not consume a strike.

## Live strike chain

`src/farmbench/runner/dispatcher.ts`:

- `failureKey = ${name}:${argsText}` (`:936`); per-call counts live in `session.failureCounts` and locks in `session.lockedCalls` (`:269-270`).
- After a handler result, `ok = status === 'ok' || 'queued' || 'partial'`; on `!ok`, increment `failureCounts` and add a lock at count ≥ 3 (`:1435-1445`). On `ok`, delete the key (`:1443-1445`).
- Earlier identical-call guards increment at `:939-964` (unknown tool) and short-circuit at count ≥ 2 with `LIMIT_REACHED` and `lockedUntilPhase:'next phase'` (`:1129-1144`).
- Counts and locks clear on phase transition / round-budget close (`:691-693`, `:1242-1243`, `:1279-1280`, `:1400-1402`, `:1426-1428`) and are snapshotted for transactional batches (`session-snapshot.ts:85-86`, `:122-123`).

## What works

- **Capped calls do not strike.** Probe B1: three repeated `record_ancillary_income({offerId:'audit-job'})` calls, including one with `recordedCents:0`/`dominanceBlocked:true`, produced `failureCounts: []` and `lockedCalls: []`; every envelope was `OK/ok` and none contained `lockedUntilPhase`.
- **Capped-with-loss calls do not strike.** Probe I1 second call (`netCents:-2000`, `dominanceBlocked:true`) also left `failureCounts: []`.
- **Genuine rejections do lock.** Probe C1 (control): three identical `NO_OFFER` calls gave codes `NO_OFFER`, `NO_OFFER`, `LIMIT_REACHED`; the third carried `lockedUntilPhase:'next phase'` and the session held `failureCounts: [["record_ancillary_income:{...}",2]]` plus the corresponding `lockedCalls` entry.
- **Lock is phase-scoped.** The dispatch guards clear counts and locks at phase boundaries (`dispatcher.ts:691-692`), matching the documented recovery hint.

## What is broken or missing for an AI agent

- **The wage-only `NO_OFFER` is a strike-bearing call for a legitimate action.** Probe K1 shows an off-farm wage attempt without a custom offer is `NO_OFFER/rejected`; repeated three times with the same args it follows the C1 path into `LIMIT_REACHED`. The cap itself is correctly not classified as a rejection, but the offer prerequisite converts honest wage attempts into lockouts (finding F2).
- **Strike state is invisible until it fires.** `failureCounts` and `lockedCalls` are never projected into `buildObservation` or any read tool (stage 1, probe L1). The agent receives `lockedUntilPhase` only in the third, already-locked envelope; there is no `strikes: 1/3` warning after the first or second call.
- **Failure identity includes the full args text.** `failureKey = name:argsText` (`:936`) means an agent that varies an irrelevant arg (e.g. a different `offerId` typo each time) never trips the lock, while an agent that retries the same correct-shaped call does. This is by design for idempotency, but combined with the hidden wage prerequisite it makes the lockout surprising.
- **Reflection can consume a rejection budget.** After evening→night→morning, the dispatcher opens Reflection (`phase-transition-probe.ts` F1); mutation tools return `PHASE_NOT_ALLOWED` there, and three such calls exhaust the reflection budget and clear counts (`F1#4-6`). An agent that does not call `end_day` to exit reflection (`reflection-probe.ts` G1) loses rounds before the morning cap can be earned.

## Fix

1. Stop returning `NO_OFFER` for wage-only calls (stage 6 fix) so legitimate attempts cannot accumulate strikes.
2. Project strike count and lock state into `buildObservation` (`strikesUsed`, `strikeLimit`, `lockedUntilPhase`) and include them in every ancillary result `data`.
3. Add regression tests asserting that (a) three capped calls leave `failureCounts` empty and (b) three wage-only calls do not lock the agent once the wage path is fixed.
4. Include the `end_day` reflection exit in the provider cheat-sheet so the morning cap is not lost to `PHASE_NOT_ALLOWED`.

## Evidence citations

`src/farmbench/runner/dispatcher.ts:269-270`, `:936-964`, `:1129-1144`, `:1435-1445`, `:691-693`; `src/farmbench/runner/session-snapshot.ts:85-86`, `:122-123`; probes `B1`, `C1`, `I1`, `K1`, `F1`, `G1`; `lat.md/tools.md#Observations:23`.
