# Dispatcher / phase-budget stress farmer

Audit of tool plumbing under pressure: round budgets, phase windows, 3-strike
locks, idempotency, transactional batches, sleep/advance and telemetry.

## Verdict

**Partially functional** (source-verified, runtime not re-probed).

The dispatcher implements the documented guards, idempotency keys, transactional
batch rollback, sleep clamping and result-code mapping. One low-severity
inconsistency was found: the `lockedUntilPhase` field is a constant string even
though the concrete recovery phase is computed alongside it. No runtime probe
was authorized, so actual budget saturation and telemetry output were not
observed.

- Technical result: plumbing is present and ordered; guards have a documented
  precedence.
- Economic result: not applicable; this is tool plumbing, not farm economics.

Enhancement pass: `Partially functional` -> `Partially functional` (unchanged).
Counts: 2 confirmed, 1 corrected, 0 invalidated, 1 new. DPF-01's rationale was corrected
(the doc does not promise a concrete phase); NEW-01 records that dry-run previews of
mutating tools are rejected at Night.

## Documents

| File | Area |
| --- | --- |
| [stage-budgets-night-gates.md](stage-budgets-night-gates.md) | Phase windows, round budgets, Night gates, 3-strike locks |
| [stage-idempotency-batches.md](stage-idempotency-batches.md) | Idempotency keys, `invokeBatch` transactionality |
| [stage-sleep-codes-telemetry.md](stage-sleep-codes-telemetry.md) | Sleep/advance clamps, result codes, telemetry, phase commit |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regressions |
| [verification.md](verification.md) | What was verified, what was not, queries, fixed setup |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days, runtime **not re-probed**.
