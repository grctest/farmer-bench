# Audit index — Crop insurance policy (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Catalog-bound premium/coverage, live indemnity, fraud notice, appeal/denial, premium billing and balanced ledger. Economic result: No entity-specific seed-1 economics; indemnity pricer `indemnityCentsFromPolicy` is live.

**Core gap:** CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`.

Verdict after renewal: **Partially functional**. Core-gap summary: CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral.

## Stages

- [Stage 1 — Identity and terms — crop insurance policy](stage-01-identity-and-terms.md)
- [Stage 2 — Opening and eligibility — crop insurance policy](stage-02-opening-and-eligibility.md)
- [Stage 3 — Pricing and settlement math — crop insurance policy](stage-03-pricing-and-settlement-math.md)
- [Stage 4 — Nightly life and deadlines — crop insurance policy](stage-04-nightly-life-and-deadlines.md)
- [Stage 5 — Cross-instrument gates — crop insurance policy](stage-05-cross-instrument-gates.md)
- [Stage 6 — Reputation and standing — crop insurance policy](stage-06-reputation-and-standing.md)
- [Stage 7 — Observation and alerts — crop insurance policy](stage-07-observation-and-alerts.md)
- [Stage 8 — Failure modes and recovery — crop insurance policy](stage-08-failure-modes-and-recovery.md)
- [Stage 9 — Profit, invariants and repeatability — crop insurance policy](stage-09-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
