# Stage 4 — Dispatcher execution

Question: does the canonical call reach `invokeTool` and mutate real farm state?

## What works

- The session maps raw model calls through `translatePerturbedCall` into `canonicalCalls`, hashes name+args for evidence, then dispatches them through the same `invokeBatch`/`invokeTool` path used by baseline runs (`src/farmbench/providers/session.ts` lines ~1105–1160) (source-verified).
- `callId` is preserved through translation, so idempotency and transcript correlation are unaffected.
- The dispatcher's guards, state commit and invariants are profile-agnostic.

## What is broken or missing

- Nothing at this stage.

## Evidence

- Source-verified: `session.ts` lines 1105–1160; `dispatcher.ts#invokeTool`.
