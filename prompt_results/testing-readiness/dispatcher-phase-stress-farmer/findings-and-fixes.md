# Findings and fixes: dispatcher / phase-budget stress

Ranked by severity. No runtime probe was authorized; all findings are
source-verified.

## DPF-01 (Low) — `lockedUntilPhase` is a constant, not the clearing phase

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts:1070` and `:1248`
  (`lockedUntilPhase: 'next phase'`); `#phaseLockRecovery` at `:150-158`.
- **Why:** the 3-strike rejection already computes the concrete
  `clearingPhase` and `expectedRecoveryTick`, but the field named
  `lockedUntilPhase` is a literal string. An agent reading only that field
  cannot tell *when* the lock clears, which contradicts the documented promise
  that the field reports the clearing phase (`lat.md/tools.md:31`).
- **Exact fix:** replace both literals with
  `lockedUntilPhase: phaseLockRecovery(session).clearingPhase` (or spread the
  recovery object and delete the literal).
- **Regression (positive):** assert
  `envelope.data.lockedUntilPhase === phaseLockRecovery(session).clearingPhase`
  for a lock raised at evening (expect `night` or the next `morning`).
- **Regression (negative):** a non-locked rejection has no
  `lockedUntilPhase` field.

## DPF-02 (Low) — Rolled-back successful calls are relabeled `VALIDATION_ERROR`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts:1784-1793`.
- **Why:** when a batch rolls back, calls that succeeded before the failing
  index are returned with `ok: false`, `status: 'rejected'` and
  `code: 'VALIDATION_ERROR'`, even though the original failure may have had a
  different code. The `failedIndex` and `reason: 'ROLLED_BACK'` are present, so
  it is recoverable, but the code no longer reflects the actual rejection.
- **Exact fix:** preserve the failing call's code for the rollback marker, or
  set `code: 'ROLLED_BACK'` and register it in `tool-codes.ts`, rather than
  reusing `VALIDATION_ERROR`.
- **Regression (positive):** a batch whose second call fails with
  `PHASE_NOT_ALLOWED` reports the rollback with that code (or `ROLLED_BACK`) and
  `failedIndex === 1`.
- **Regression (negative):** a fully successful batch returns each call's own
  original code.

## DPF-03 (Low) — No runtime dispatcher probe in this environment

- **Evidence class:** process gap.
- **File/symbol:** n/a.
- **Why:** the brief forbids running tests or a dispatcher probe, so budget
  saturation, telemetry contents and actual lock clearing were not observed.
- **Exact fix:** authorize a deterministic seeded dispatcher probe and capture
  transcripts per phase.
- **Regression (positive):** the probe fills a phase to its round limit and
  asserts the next call returns `ROUND_BUDGET_EXHAUSTED`.
- **Regression (negative):** a call under the limit still dispatches.
