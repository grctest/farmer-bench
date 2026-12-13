# Dispatcher / phase-budget stress farmer - fresh audit

Source-only audit of the tool plumbing under pressure: round budgets, phase
windows, three-strike locks, idempotency, transactional batches, sleep/advance,
result codes and telemetry. Evidence class: `source-verified`. Runtime was **not
re-probed** (no test suite, dispatcher probe or model provider).

Grounding documents: `lat.md/simulation.md`, `lat.md/tools.md`,
`lat.md/tool-domains.md`, `lat.md/error-model.md`, `lat.md/runner-internals.md`,
`lat.md/cli-and-operations.md`, `lat.md/scheduler.md`.

## Verdict

**Largely functional with configuration and contract gaps.** Guard ordering,
round budgets, night gates, batch rollback, sleep clamping, phase commits and
result-code mapping are implemented and internally consistent. The main gaps are
that the run's observability percentages are never consumed, the three-strike
failure key can be evaded by alias spelling, batch results drop unexecuted calls,
and a few guard/precedence details disagree with the documented contract.

## Severity counts

| Severity | Count |
| --- | --- |
| High | 0 |
| Medium | 2 |
| Low | 6 |
| Info | 2 |

## Documents

| File | Area |
| --- | --- |
| [stage-budgets-night-gates.md](stage-budgets-night-gates.md) | Round budgets, phase windows, night gates, guard precedence |
| [stage-idempotency-batches.md](stage-idempotency-batches.md) | Idempotency keys, 3-strike locks, `invokeBatch` rollback |
| [stage-sleep-codes-telemetry.md](stage-sleep-codes-telemetry.md) | Sleep/advance clamps, result codes, telemetry and observations |
| [stage-replay-persistence.md](stage-replay-persistence.md) | Phase commits, replay/resume, run-store reads |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regressions |
| [verification.md](verification.md) | Verified / not verified, queries, setup |

## Fixed evidence setup

Seed 1, single shipped ruleset, 365-day attempt, full observability unless a
finding names a level. No live run; every claim traced to source.
