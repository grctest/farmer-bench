# Stage 4 — Failure trigger

Question: does a mid-batch failing step abort deterministically and skip later calls?

## What works

- **source-verified** a step's rejection is returned as a normal `ToolEnvelope`
  (`{ ok: false, code, data }`), not thrown, so the loop continues deterministically; the
  behavior is the same on every replay.
- **source-verified** the code comment at dispatcher.ts:1806-1808 documents the intent:
  "Calls apply independently in order: an earlier reservation is visible to later calls, and
  one rejection never discards the others' effects."

## Gaps

- **The documented rollback does not happen.** `lat.md/tools.md:21` says `invokeBatch` "runs
  multi-call rounds transactionally with rollback", and `:23` says it "rolls back state and
  transcript together on the first failure so a rejected batch leaves no phantom phase". The
  implementation neither aborts on failure nor skips later calls, and never restores.
- A later call in the batch can therefore act on the side effects of an earlier failed call,
  and the batch's partial effects are committed as-is.

## Fix

- Decide the contract: either (a) implement the doc by breaking on the first `!result.ok`,
  calling `restoreSessionMutable(session, snapshot)` and returning the results up to the
  failure (keeping the failure-count/locked-call monotonic merge), or (b) change the docs to
  the independent-application semantics and publish that a batch is not atomic. Given the
  prompt lens, (a) is the intended behavior.
