# Stage 8 — Evidence and settlement

## Question

Does the before/after intra-batch comparison show the snapshot's guarantees holding in state, or is rollback partial? Does the agent learn that rollback happened?

## Intended contract (docs)

`lat.md/tools.md#Dispatcher sessions:15-17` promises transactional batches and idempotent, budgeted invocation. `lat.md/public-api.md#Tool envelopes:13-17` says responses are discriminated unions so consumers narrow outcomes without casts, naming `isSuccessfulEnvelope`/`isFailedEnvelope`. `lat.md/runner-internals.md#Failure classification:25-29` says one classifier maps observable response evidence onto failure classes, and `lat.md/validity-evidence.md#Automated evidence assembly` says evidence is collected and pinned rather than asserted.

## What works (the state-level guarantees)

- The captured seams really are restored in one `--seed 1` session: full state hash `9a9a3687…` identical before/after; work-order array hash `2206d23d…` identical; clock ticks 0→0; transcript 1→1; idempotency 1→1; cascade control replay changes state, proving mutations were real (`probe-09-rollback.ts`, `probe-09-full.ts`).
- Grid raster, persistence checkpoint, and a full 365-day season all settle: grid digest restored (`e3bb0fda…`), store checkpoint restored, and 1460 dispatcher ticks complete with 0 failures and final hash `8a648f99…`, `navCents: 19359296` (`probe-09-season.ts`).
- One failed batch costs exactly one round (`roundsUsed` 1→2), so a rollback cannot be used to obtain free attempts.

## What is broken or missing for an AI agent

- **Stale success envelopes.** The two successful steps are returned with `ok:true`, `WO-002`, and `resumeConditions: {min_soil_temp:99}` although those mutations were reverted. Their `stateHash` values (`81979495…`, `5e7cb6b9…`) do not match the final state hash `9a9a3687…`; replaying just those two steps reproduces those hashes (`probe-09-full.ts`). No envelope contains a rollback marker (`envelopesHaveRolledBackMarker: false`). `withCurrentRoundMetadata:193-215` only refreshes round metadata, not state-derived fields.
- **Provider telemetry cannot see the failure.** `providers/session.ts:821` calls `invokeBatch` but never inspects results for `ok:false`; `errorCode` is set only from prompt parsing at `:794-804`. The round is emitted as `status:'completed'` at `:878` and the transcript entry at `:904` carries `errorCode` (null for a clean model response) even when the batch rolled back. The only post-batch result use is `results.some(r => r.phaseClosed !== undefined)` at `:917`.
- **Human play mirrors the gap.** `runner/play.ts#submitPlayCalls:97-109` writes only `call.name=result.code` into history, so `start_work_order=OK, no_such_tool_09=UNKNOWN_TOOL` is recorded without noting that the `OK` was rolled back.
- **Published narrowing helpers are unused in production.** `isSuccessfulEnvelope`/`isFailedEnvelope` (`dispatcher.ts:346-357`, re-exported at `public/ops-runner.ts:60-61`, documented in `lat.md/public-api.md#Tool envelopes`) have no `src/` caller; only `tests/unit/tools/boundary.test.ts:125-126` uses them. The natural consumers are precisely the provider and play result loops above.
- **Failure evidence is erased**, so the third failing batch never returns `LIMIT_REACHED` (`probe-09-strike.ts`) — the guard is documented in `lat.md/testing-readiness.md#Guard coverage:11` as holding, but only for plain `invokeTool`.

## Fix

1. Add a `rolledBack`/`failedIndex` marker to every envelope returned by a failed batch and recompute `stateHash`/`navCents` from the restored state (or tag them `stale: true`).
2. In `providers/session.ts`, use `isFailedEnvelope(results.find(...))` to set an `errorCode` from the first failing envelope before `notify status:'completed'` (`:878`) and before building the transcript entry (`:904`), and classify the round as `agent_failure`/rejected where appropriate.
3. In `runner/play.ts#submitPlayCalls`, append a `rolledBack` marker to history when any result is failed.
4. Preserve `failureCounts`/`lockedCalls` bookkeeping across restore (stage 5/F1) so the 3-strike lock applies to batches.
5. Either wire the published envelope-narrowing helpers into (2)/(3) or remove them from the public barrel and update `lat.md/public-api.md#Tool envelopes` and `api-manifest.json`.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeBatch:1518-1569`, `#withCurrentRoundMetadata:193-215`, `src/farmbench/runner/dispatcher.ts:346-357`; `src/farmbench/providers/session.ts#runProviderDay:794-804,821,878,904,917`; `src/farmbench/runner/play.ts#submitPlayCalls:93-109`; `src/farmbench/public/ops-runner.ts:56-63`; `--seed 1` probes `probe-09-rollback.ts` scenario 1 (`envelopesHaveRolledBackMarker: false`), `probe-09-full.ts` (`fullState`), `probe-09-strike.ts`, `probe-09-season.ts`, orientation probe.
