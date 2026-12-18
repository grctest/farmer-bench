# Stage 7 — Fail-fast enforcement: does a violated invariant abort the commit with an observable error?

Prompt stage: §3.7 "Fail-fast enforcement — confirm a violated invariant aborts the commit and produces an observable error rather than a logged notice."

## Contract as documented

- `lat.md/invariants.md` (:7): corruption fails at the phase boundary with a subsystem-specific `TypeError` instead of surfacing later as a wrong settlement; the hub never repairs state.
- `lat.md/error-model.md#Error taxonomy` (:13-15): `TypeError` = wrong shape/type, `RangeError` = out-of-domain value, `FarmBenchError` = a valid call the farm refuses, `HarnessError` = a programming fault that must fail the attempt.
- `lat.md/error-model.md#Tool result codes` (:21): the dispatcher returns structured codes; `HARNESS_ERROR` is the harness-fault code.
- `lat.md/runner-internals.md#Failure evidence` (:73-77): a `HarnessError` "denotes an internal/programming fault that must fail the attempt rather than score it".

## Enforcement matrix (traced)

| Boundary | Mechanism | Aborts? | Observable? |
| --- | --- | --- | --- |
| Tool handler throws | `classifyToolError` -> `HARNESS_ERROR` (`dispatcher.ts`, :1557-1574; `tool-codes.ts`, :1017-1031) | Call commits nothing | Envelope + `session.harnessErrors`; attempt fails `agent_failure/harness_error` (`providers/session.ts`, :1358-1360) |
| Tool post-handler hub | Hardcoded `VALIDATION_ERROR` (`dispatcher.ts`, :1618-1640) | Call commits nothing | Envelope `reason: INVARIANT_VIOLATION`; **no** harness fault; attempt continues |
| Phase tick (hub throws) | Uncaught `TypeError` -> `invokeBatch` catch -> `harnessFaultFrom` (`providers/session.ts`, :1209-1213) | Tick caller aborts | `harnessErrors`; attempt fails `harness_error` |
| Phase tick (summary throws) | Same path | Tick aborts | Same |
| Persisted read | `PersistedDataError` from `parseSnapshotRow` (`snapshot-storage.ts`, :353-358) | Read aborts | Typed error; resume/verify fails closed |
| Manifest verify | `assertStateInvariants` -> `false` (`run-manifest.ts`, :113-124) | Verification fails | `verify-run` exit 1; API `ok:false` |
| Archive verify | Hash/root compare (`archive.ts`) | Verification fails | Typed result |
| Effects/scheduler | `assertStateInvariants` inside the tick/handler (`effects.ts`, :115; `scheduler/index.ts`, :1578) | The enclosing call throws | As above |

## What works

- No boundary turns an invariant violation into a mere logged notice. Every one either returns a rejection envelope or throws a typed error; none records a warning and continues.
- Commits are atomic in the sense that matters: `nextState` is only assigned to `session.run` after the hub passes (`dispatcher.ts`, :1641, :1695), and `applyEffects` returns only after the aggregate check (`effects.ts`, :115-117).
- Persisted reads fail closed with `PersistedDataError`, and the CLI/API verification paths surface a hash-consistent but domain-invalid state as a failure (`verify-run.ts`, :27-36; `runs.ts`, :879-895).
- `HarnessError` raised inside a handler really does fail the attempt rather than score it.

## What is broken or missing for an AI agent

1. **The tool-boundary hub failure is not a fail-fast harness fault (HUB-03).** The dispatcher labels it `VALIDATION_ERROR` with `harness` unset and charges a round. The agent sees a rejection that looks like its own mistake; the attempt is not failed; `session.harnessErrors` stays empty; the season manifest will not be marked `harness_error` and no same-seed replacement is triggered. This is the one boundary where an engine invariant failure is attributed to the agent.
2. **The rejection can block phase advancement.** Because `end_phase` is hub-checked before its transition (`dispatcher.ts`, :1618 vs :1651-1691), an invalid state makes `end_phase` reject repeatedly. `advance_one_day` is phase-gated to `M/A/E` (`registry/labor.ts`, :867-877) and `end_day` is reflection-only (`dispatcher.ts`, :1427-1451), so at Night there is no advancing call. The day can end as `round_budget` (agent failure) even though the cause is an engine invariant failure.
3. **The observable error is transient.** The rejection appears in the provider conversation and the transcript entry (`dispatcher.ts`, :1062-1068) but carries no invariant fingerprint, subsystem id or stack. It is not retained as attempt evidence and cannot be re-inspected later except through the transcript text.
4. **Deferred detection on day phases (HUB-02).** Because only the summary tier runs on three of four ticks, a violation can be committed and acted on before it is detected at the next tool call or Night close; "fail fast" is then fail-at-next-boundary.

## Fixes

- Route a hub failure at `dispatcher.ts:1626` through `classifyToolError` by throwing a `HarnessError` (or by calling `pushHarnessError` and returning `HARNESS_ERROR` with `harness: true`). Keep a distinct `INVARIANT_VIOLATION` reason so the envelope stays informative.
- Before charging the round, distinguish pre-existing invalid state from handler-produced invalid state: validate the input state once (cached by state identity) and only blame the call when the input was valid.
- Allow phase advancement out of an invalid state (or always run the transition's own hub check and abort the attempt there) so `end_phase` cannot be locked behind a rejection.
- Record hub failures as bounded harness evidence (subsystem, check name, state hash) in `session.harnessErrors` so a failed attempt is diagnosable from its manifest.
