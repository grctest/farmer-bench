# 03 - Retry and NAV: no guaranteed-once retry

Prompt criteria 4 and 5: a second attempt with a fresh idempotency key either
completes once or rejects with a specific code, and a rolled-back batch leaves
NAV and the canonical state hash identical to the pre-batch value.

## Retry semantics

The idempotency key is content-addressed and scoped by the caller's `callId`
(`dispatcher.ts#idempotencyKey` 922-940):

- same `callId` + same arguments -> the cached envelope is replayed
  (`dedupe: 'cached'`);
- fresh `callId` (a "fresh idempotency key") -> a different key, so the call
  executes again;
- no `callId` -> the key includes `roundsUsed`, so after the round charge a retry
  also gets a different key.

There is no farm-domain dedupe behind `borrow_operating_line`: two executions
produce two draws. Runtime probe on seed 1: first batch left debt `100,000c`;
a second batch with `callId: "call-a2"` and the same arguments left debt
`200,000c`. The retry neither completed once nor rejected - it applied twice.

A same-key retry is safe, but nothing forces a fresh agent turn to reuse the old
`callId`; the caller has to choose it.

## NAV and canonical state hash

Because the batch is not rolled back, criterion 5 cannot be satisfied when any
call in the batch succeeds before a later failure:

- pre-batch: cash `10,000,000c`, debt `0c`;
- post-batch: cash `10,100,000c`, debt `100,000c`;
- NAV and `canonicalHash(state)` are both pure folds of the committed state, so
  both move with the mint.

`computeNav` (`scoring.ts` 1032-1038) and `canonicalHash`
(`core/canonical.ts` 68-70) are deterministic and would agree after a genuine
rollback; the gap is that no rollback happens. The invariant hub accepts the
post-batch state, so nothing flags the half-settled batch.

## Successful retry shape

If the retry repeats the *whole* batch and every call now succeeds, the first
call executes a second time unless its original `callId` is reused. The only
safe retry forms are:

- reuse each `callId` exactly (cached replay), or
- inspect the per-call envelopes, drop the ones that already succeeded, and
  retry only the failed calls.
