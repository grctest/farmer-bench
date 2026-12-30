# Fail-fast enforcement

## Scope

Confirm a violated invariant aborts the commit and produces an observable error rather than a logged notice.

## What works

- **Tool commit:** the hub check happens before `session.run = nextRun`; on failure the dispatcher returns `rejectedToolEnvelope` with `VALIDATION_ERROR` + `reason: 'INVARIANT_VIOLATION'` and the error message (P2). No partial commit. The rejection charges a round but returns before the failure-count bookkeeping, so it does not earn the three-strike call lock; the result carries `cashBeforeCents`/`cashAfterCents` receipts.
- **Tick commit:** any hub failure throws (`TypeError`/`RangeError` from the validators) out of `runTick`; an attempt running `end_phase` catches it at `season/attempt.ts:802-838` and rethrows `AttemptHarnessFailure`, failing the attempt rather than scoring a corrupt state. Nothing is written to snapshots after the throw (except best-effort recovery of the last good state in the catch).
- **Persisted read:** `PersistedDataError` (`STATE_HASH_MISMATCH` or `INVALID_PERSISTED_DATA`) is thrown and the row is not returned (P4). `verifyRunManifest` catches the hub error and returns `false` (`run-manifest.ts:119`).
- **No notice-only path.** `stateInvariantVerdicts` is only used for UI diagnostics; the gate itself throws. No code swallows an invariant error into a notice.
- **Independent checks add defense in depth:** `applyEffects` (`effects.ts:117`), `scheduler` (`scheduler/index.ts:1601`), `machinery-repair` (`machinery-repair.ts:463`), `facade` (`createRun`/`endPhase`/`applyFieldZones`), `scenario` (`scenario.ts:825`), `cli verify-run` (`verify-run.ts:28`).

## What is broken or missing for an AI agent

- **The agent-visible error is a generic string (F1-adjacent).** At the tool boundary the code is `VALIDATION_ERROR` and the only domain hint is `data.message`. `stateInvariantVerdicts` is not attached. An agent can confuse a data/hub fault with its own invalid input.
- **Tick failures bypass the tool envelope.** A hub failure inside `end_phase` becomes an `AttemptHarnessFailure` (room for an operator to see it in attempt evidence, but the agent gets no tool response and the day ends abruptly). This is intentional fail-fast, but it should be documented as an attempt outcome.
- **Read-only calls skip the gate (F3)**, so a corrupted in-memory state can still be read (`get_observation` returned `OK`, P2). The read gate catches persisted corruption, so this only matters for in-session corruption.
- **`verifyRunManifest` returns `false` rather than a typed error** for invariant failures, which is correct for the boolean API but means callers that only look at the boolean cannot tell a hash mismatch from a hub failure.

## Fix

- Attach `domain`/`verdicts` from `stateInvariantVerdicts(nextState)` to the rejection data in `dispatcher.ts:1666-1677`, and/or introduce a dedicated status/code for invariant violations.
- Document the attempt-level behavior for tick hub failures (harness failure, not a retryable tool rejection) in `lat.md/error-model.md` / `lat.md/simulation.md`.
- Validate read-only results (F3) or validate at session entry.

## Status

- Evidence: `source-verified`, `runtime-probed` (P2, P4, P3), `lat.md/error-model.md`.
- Outcome: **pass — fail-fast and observable; rejection payload could be richer**.
