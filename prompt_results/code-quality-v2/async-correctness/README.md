# Async correctness audit — index

Read-only end-to-end audit of promise handling. Role: senior engineer auditing promise handling from call site to completion; offline adapter inspection only, no live provider. Nothing was edited.

## Evidence legend

- **source-verified** — checked against current code/docs.
- **runtime-probed** — command actually run; exit code quoted.

## Steps

1. [Find floating promises](step-1-floating-promises.md) — compiler-backed gate output.
2. [Decide the contract](step-2-contracts.md) — await/return/`void` decisions.
3. [Handle failures](step-3-failures.md) — provider/harness error mapping.
4. [Preserve ordering](step-4-ordering.md) — commits, archives, evidence appends.
5. [Keep timing out of state](step-5-timing.md) — wall-clock in hashes.
6. [Validation](step-6-validation.md) — floating-promises/check/tests/`lat check`.

[Findings and exact fixes](findings-and-fixes.md).

## Verdict

**PASS with minor findings**: `bun run floating-promises` reports zero floating promises; provider day, archive manifest and season orchestration awaits are source-verified and correctly ordered. Two low/medium issues: two `void` calls that discard pure synchronous results in `livestock-cohorts.ts:1019-1020`, and inline unknown-to-string conversions in `providers/session.ts:639,848` that bypass `errorMessage` on evidence/telemetry paths.
