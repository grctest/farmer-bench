# Stage 6 — Observation and alerts

## Claim under audit

Do status tools disclose regulator standing, band, obligations and the next filing/enabling tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `observe-views.ts:754-763` | source-verified | generic counterparty slice lists regulator score/band/multiplier |
| `compliance.ts` notices | source-verified | late filing visible as notice, not standing row |
| `observe-views.ts` regulator-specific search | source-verified (absent) | no slice naming regulator obligations / next tool (R-02) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | generic counterparty slice | rhythm/observation | read-only | n/a | — | score + band + enablingTool | — | `observe-views.ts:754-763` | source-verified |
| Gap | regulator dashboard | absent | — | n/a | — | obligations/next tool not shown | — | R-02 | source-verified (gap) |

## Verdict

**Partially functional.** Generic score/band is observable; no regulator-specific row with obligations/next tool (**R-02**). Runtime not re-probed.

## Regression scenarios

Positive: a late filing surfaces regulator score, band, penalty and next enabling tool after R-02. Negative: filing remains notice-only; test must fail after fix.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `POLLUTION_RIDER_PREMIUM_RATE`, `REPUTATION_TRUSTED_MIN_SCORE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
