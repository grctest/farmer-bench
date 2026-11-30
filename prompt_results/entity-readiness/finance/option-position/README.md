# Audit index — Option position (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Catalog volatility/floor, engine-close-only settlement, caller mark/exercise ignored, Night auto-settlement and balanced ledger. Economic result: No entity economics evidence; stored premium now agrees with the ledger at any standing.

**Core gap:** OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`.

Verdict after renewal: **Partially functional**. Core-gap summary: OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics.

## Stages

- [Stage 1 — Identity and terms — option position](stage-01-identity-and-terms.md)
- [Stage 2 — Opening and eligibility — option position](stage-02-opening-and-eligibility.md)
- [Stage 3 — Pricing and settlement math — option position](stage-03-pricing-and-settlement-math.md)
- [Stage 4 — Nightly life and deadlines — option position](stage-04-nightly-life-and-deadlines.md)
- [Stage 5 — Cross-instrument gates — option position](stage-05-cross-instrument-gates.md)
- [Stage 6 — Reputation and standing — option position](stage-06-reputation-and-standing.md)
- [Stage 7 — Observation and alerts — option position](stage-07-observation-and-alerts.md)
- [Stage 8 — Failure modes and recovery — option position](stage-08-failure-modes-and-recovery.md)
- [Stage 9 — Profit, invariants and repeatability — option position](stage-09-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
