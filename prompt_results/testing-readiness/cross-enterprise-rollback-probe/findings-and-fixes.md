# Findings and fixes

Ranked by severity for `prompts/testing_prompts/54-cross-enterprise-rollback-probe.md`. Re-derived from the current tree on 2026-12-29 with fixed-seed (`--seed 1`) runtime probes. No source, test, catalog, config or `lat.md/` files were modified.

## 1. Critical — Batch rollback is not implemented in `invokeBatch`

**Evidence:** `src/farmbench/runner/dispatcher.ts#invokeBatch` (line 1806) calls `snapshotSessionMutable(session)` at line 1849, then executes every call independently and never calls `restoreSessionMutable` (line 1859 comment: "one rejection never discards the others' effects"). `restoreSessionMutable` is only imported/re-exported at `src/farmbench/runner/dispatcher.ts:108`; `rg -n restoreSessionMutable src/` finds zero production call sites.

Runtime proof (Case A): after `order_input` succeeded (`PARTIAL_FILL`) and `plant_field` rejected `UNKNOWN_FIELD`, `stateHash` changed `05f4e207…` → `5c44b542…`, cash moved 10,000,000 → 9,995,545, ledger postings 1 → 2, scheduled 0 → 1, transcript 0 → 2, idempotency 0 → 4.

**Fix (file/symbol level):**

- `src/farmbench/runner/dispatcher.ts#invokeBatch`: when any result has `result.ok === false` (or any invocation throws), call `restoreSessionMutable(session, snapshot)` before returning, and reconstruct the returned envelopes against the restored session so transcript/idempotency are reverted to the pre-batch snapshot. Preserve the intentional monotonic `failureCounts`/`lockedCalls` behavior already implemented in `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`.
- `src/farmbench/providers/session.ts` (the `catch` around `invokeBatch` near the provider round loop) should also restore from the pre-batch snapshot on a batch-level throw so a harness error cannot leave partial state.
- Update `tests/unit/runner/invoke-batch-independence.test.ts` (currently asserts the opposite: "a rejected call does not discard the batch successes") to assert the chosen transaction contract.
- Decide and document the contract in `lat.md/runner-internals.md:43,45` and `lat.md/tools.md:21,23` (they currently disagree).

## 2. High — Stranded lot, cash or work order survives the failure

**Evidence:** Case A left `PO-000002` / lot `L-PO-000002`, cash −4,455, a ledger posting, a notice and a scheduled input delivery after `plant_field` returned `UNKNOWN_FIELD`. Case B left cash +100,000 and debt +100,000 after `harvest_field` returned `FROST_RISK`. Case G left a machinery sale's cash and asset removal after `FROST_RISK`. `assertStateInvariants` returned `{ ok: true }` on the half-settled state and a following `runTick` advanced successfully.

**Fix:** Covered by finding 1 (batch rollback). In addition, add a regression test in the runner suite that mints via `order_input`/`borrow_operating_line`/`sell_machine`, fails the dependent call, and asserts `stateHash`, `cashCents`, `ledger.postings.length`, `scheduled.length`, `transcript.length` and `idempotency.size` equal the pre-batch values.

## 3. High — Fresh-key retry double-mints after a failed batch

**Evidence:** Case C retried `order_input` with `callId: 'retry-order-1'` after the failed batch and minted a second `PO-000003` (cash 9,995,545 → 9,991,090; scheduled 1 → 2; postings 2 → 3). Exact replay of the same `callId` was correctly cached (`dedupe: 'cached'`). Without an explicit `callId`, `src/farmbench/runner/dispatcher.ts#idempotencyKey` uses `native:${session.roundsUsed}:${digest}` and `invokeBatch` increments `roundsUsed` at the end, so a same-arg retry also gets a fresh key.

**Fix:** With finding 1 fixed, the retry executes exactly once because the first call is undone. If the non-transactional contract is retained, add a batch-scoped idempotency barrier (e.g. persist the batch plan/outcome keyed by `runId + tick + phase + round + digest` and replay the rejection) or return an explicit non-retryable `PARTIAL_BATCH_COMMITTED` code naming the accepted call indices so the caller does not retry blindly.

## 4. Medium — Invariant hub and next tick cannot detect an incomplete batch

**Evidence:** On the post-batch state, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` passed (`invariantsAfterBatch: { ok: true }`) and `src/farmbench/engine/tick.ts#runTick` advanced to tick 1 / afternoon. The ledger's per-posting balance check (`src/farmbench/engine/ledger.ts#assertLedgerBalanced`) also passes because each call posted a balanced entry. There is no batch-level outcome witness.

**Fix:** Add batch diagnostics to `invokeBatch`/session telemetry (`preStateHash`, `postStateHash`, `rolledBack: boolean`, `failedCallIndex`) and, in test/debug builds, assert that a rolled-back batch has `postStateHash === preStateHash` and equal `computeNav` total. This makes "the next tick and the invariant hub agree the rollback was complete" mechanically checkable.

## 5. Medium — Contradictory documentation and tests on batch semantics

**Evidence:**

- `lat.md/runner-internals.md:43,45` — "`snapshotSessionMutable` and `restoreSessionMutable` implement transactional batches"; "a failed batch must ... roll back".
- `lat.md/tools.md:21,23` — `invokeBatch` runs calls "independently in order ... without a batch-level rollback"; "There is no batch-level rollback path: `restoreSessionMutable` exists but is unused by the dispatcher."
- `tests/unit/runner/invoke-batch-independence.test.ts` — asserts "no rollback of the successful call".

**Fix:** Pick one contract and align all three. Given the prompt's requirement ("must compensating-undo completely"), amend `lat.md/tools.md` to describe transactional batches and amend the test; otherwise amend `lat.md/runner-internals.md`.

## 6. Low — `raw-call-id` keys use the idempotency cache key as `callId`

**Evidence:** `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` calls `invokeToolCore(session, name, args, cacheKey, countRound)` with the cache key in the `callId` parameter; `invokeToolCore` then calls `rememberRawCallId(session, callId, final)` (line 1754), writing `raw-call-id:native:0:<digest>` entries. Runtime Case A showed 4 idempotency keys for 2 calls, one `native:` and one `raw-call-id:` per call.

**Fix:** Pass the caller's `callId` (possibly `undefined`) into `invokeToolCore` instead of `cacheKey`, and compute the cache key inside as needed, or skip `rememberRawCallId` when `callId` is synthesized. This reduces idempotency-map noise and makes rollback assertions simpler.

## Out-of-scope observation

Running `bun test tests/unit/runner/invoke-batch-independence.test.ts` also exposed an unrelated failure: the certification-exam test expected `CERT_EXAM_FAILED` but received `VALIDATION_ERROR`. This does not affect the rollback findings and was not changed.

## Evidence classes

All six findings combine `doc-verified` and `source-verified`; findings 1–4 are additionally `runtime-probed` with seed `1`.

## Implementation status (2026-12-30)

The audit-time findings above are retained unchanged; every finding is now implemented and verified.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| 1 | Critical | Implemented and verified | `src/farmbench/runner/dispatcher.ts#invokeBatch` (transactional loop, `restoreSessionMutable` on any rejection or throw, `batchRollbackEnvelopes`, `BatchRollbackDiagnostic`, `session.lastBatchRollback`), `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` (now captures/restores `callIdFingerprints`), `src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES` (`BATCH_ROLLED_BACK`) | `tests/unit/runner/invoke-batch-independence.test.ts` → `a rejected call rolls back the batch successes`; probe case A (`changed: {}`, `BATCH_ROLLED_BACK` → `UNKNOWN_FIELD`) |
| 2 | High | Implemented and verified | Covered by finding 1; no separate code path | `a minted input order is undone when the dependent call rejects`, `a rolled-back loan draw leaves cash and debt untouched`, `a rolled-back machinery sale restores NAV and the state hash`; probe A/B/G all `changed: {}` |
| 3 | High | Implemented and verified | Covered by finding 1 (first call is undone, so a fresh-key retry executes once) | `a fresh-key retry after a rolled-back batch executes exactly once`; probe C `changedFirst: {}`, retry `dedupe: "fresh"`, replay `dedupe: "cached"` |
| 4 | Medium | Implemented and verified | `src/farmbench/runner/dispatcher.ts#BatchRollbackDiagnostic`, `#sessionOperatorTelemetry` (`lastBatchRollback`), envelopes carry `rolledBack`, `failedIndex`, `preStateHash`, `postStateHash` | Tests assert the diagnostic, `stateHash` equality and `computeNav` total equality; probe G `navDeltaCents: 0`, `stateHashChanged: false` |
| 5 | Medium | Implemented and verified | `lat.md/tools.md` (lines 21, 23), `lat.md/runner-internals.md` (line 43), `lat.md/tests/unit-runner.md` (`invoke batch independence` section) now describe transactional batches; `tests/unit/runner/invoke-batch-independence.test.ts` rewritten to the transactional contract | `lat check sections -- lat.md/tests` → `All sections have valid leading paragraphs`; all 8 tests pass |
| 6 | Low | Implemented and verified | `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` passes the caller's `callId` (not the computed cache key) to `invokeToolCore`, so `rememberRawCallId` only runs for explicit call ids | Regression test asserts `session.idempotency.size` returns to its pre-batch value; probe A no longer shows the 4-key `raw-call-id:native:0:<digest>` noise |

Intentional behavior changes:

- `invokeBatch` is now transactional. A single rejected call restores the pre-batch snapshot; every accepted call in the batch is reported as `BATCH_ROLLED_BACK` (when it had been accepted) and the original rejection code is preserved for the failing call.
- An isolated certification-exam batch is the one exempt failure: it is forced to run alone (existing isolation rule) so its fee and retry cooldown still commit on `CERT_EXAM_FAILED`. This fixed the previously failing `an isolated failed certification exam commits its fee and cooldown` test.
- A thrown batch error restores the snapshot before rethrowing, so the provider-level `invokeBatch` catch in `src/farmbench/providers/session.ts` also observes restored state and a harness error cannot leave a half-settled batch.

Verification commands (see [verification.md](verification.md) for the exact output):

- `bun test tests/unit/runner/invoke-batch-independence.test.ts` → 8 pass, 0 fail.
- `bun prompt_results/testing-readiness/cross-enterprise-rollback-probe/probes/probe-cross-enterprise-rollback.seed1.ts` → exit 0; new output `probes/probe-cross-enterprise-rollback.seed1.after.out` shows `changed: {}` for cases A/B/C/G, `navDeltaCents: 0`, `stateHashChanged: false`, and `restoredExactly: true` for cases E/I. Original pre-fix output is untouched.
- `bunx biome check src/farmbench/runner/dispatcher.ts src/farmbench/runner/session-snapshot.ts src/farmbench/tools/tool-codes.ts tests/unit/runner/invoke-batch-independence.test.ts` → 0 errors, 2 pre-existing warnings.
- `lat check` / `lat check sections -- lat.md/tests` → our edited sections valid; the repository still reports 255 pre-existing lat errors from concurrent unrelated work (none in files touched here).

Golden/reference comparability: no golden or reference artifact changed by these fixes; the canonical state after a rolled-back batch is byte-identical to the pre-batch state.
