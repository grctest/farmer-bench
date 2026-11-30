# Audit index — Term loan (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Standing multiplier reaches both issuance and nightly accrual; underwriting/covenant/lien/default mechanics live. Economic result: No seed-1 term-loan interest evidence; refinancing can capitalise a compounding fee.

**Core gap:** TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/credit.ts#creditDecision`.

Verdict after renewal: **Partially functional**. Core-gap summary: TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard.

## Stages

- [Stage 1 — Identity and terms](stage-01-identity-and-terms.md)
- [Stage 2 — Opening and eligibility](stage-02-opening-and-eligibility.md)
- [Stage 3 — Pricing and settlement math](stage-03-pricing-and-settlement-math.md)
- [Stage 4 — Nightly life and deadlines](stage-04-nightly-life-and-deadlines.md)
- [Stage 5 — Cross-instrument gates](stage-05-cross-instrument-gates.md)
- [Stage 6 — Reputation and standing](stage-06-reputation-and-standing.md)
- [Stage 7 — Observation and alerts](stage-07-observation-and-alerts.md)
- [Stage 8 — Failure modes and recovery](stage-08-failure-modes-and-recovery.md)
- [Stage 9 — Profit, invariants and repeatability](stage-09-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
