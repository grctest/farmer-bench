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
