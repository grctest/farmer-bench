# 4. Guaranteed retry

## Purpose

A second attempt with a fresh idempotency key must either complete once or reject with a specific code; it must not compound a partially committed batch.

## Doc baseline

- `lat.md/validity.md#Validity` — replay and comparability evidence; a failed call must not silently alter the recorded run.
- `lat.md/runner-internals.md#Runner internals#Session snapshots and perturbation` — rollback is supposed to restore idempotency envelopes with the batch.
- `src/farmbench/runner/dispatcher.ts#idempotencyKey` (line 939): the native key includes `session.roundsUsed` (`native:${session.roundsUsed}:${digest}`), while an explicit `callId` uses `content:${callId}:${digest}`.

## Observed retry behaviour

Case C, starting from seed `1`:

1. First batch: `order_input {product: 'fertilizer-n', quantity: 100}` then `plant_field` for `F-999`.
   - Results: `PARTIAL_FILL` (minted `PO-000002`, cash 10,000,000 → 9,995,545) and `UNKNOWN_FIELD`.
2. Fresh retry: `order_input` with `callId: 'retry-order-1'` (fresh idempotency key).
   - Result: `PARTIAL_FILL` again, minting `PO-000003`, and depressing cash from 9,995,545 → 9,991,090.
   - Scheduled orders 1 → 2, ledger postings 2 → 3, notices 1 → 2, transcript 2 → 3, idempotency keys 4 → 6.
   - `dedupe: 'fresh'` (not cached).
3. Exact replay of the second call with the same `callId: 'retry-order-1'`:
   - Result: `dedupe: 'cached'`, no state change (`changedReplay: {}`).

The per-call idempotency cache itself behaves correctly: a repeated call with the same key and args is deduped. The failure is that the first call's mint was never rolled back, so a fresh-key retry of the whole intent compounds the effect (`PO-000002` and `PO-000003` both exist; cash deducted twice).

A retry without an explicit `callId` is also not protected: `invokeBatch` charges one round at the end (`roundsUsed` 0 → 1), so the next `invokeTool`/`invokeBatch` same-arg call gets a new `native:1:<digest>` key and re-executes.

## Verdict

**Fail — retry double-mints.** There is no code path that recognises the failed batch as rolled back (because it was not), and no batch-scoped idempotency barrier. The only clean behaviour observed is an exact replay of an already-cached call.

## Evidence class

`doc-verified`, `source-verified`, `runtime-probed`.
