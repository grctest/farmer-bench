# Audit index — Collateral and lien (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Canonical alias schema parity fixed; pledge/lien gates widely wired; state-recorded receipts gate stored-lot collateral. Economic result: No entity economics evidence; the `whatIf` readout still publishes a caller-influenced `rateBps`.

**Core gap:** LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`.

Verdict after renewal: **Partially functional**. Core-gap summary: LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational.

## Stages

- [Stage 1 — Identity and terms — collateral and lien](stage-01-identity-and-terms.md)
- [Stage 2 — Opening and eligibility — collateral and lien](stage-02-opening-and-eligibility.md)
- [Stage 3 — Pricing and settlement math — collateral and lien](stage-03-pricing-and-settlement-math.md)
- [Stage 4 — Nightly life and deadlines — collateral and lien](stage-04-nightly-life-and-deadlines.md)
- [Stage 5 — Cross-instrument gates — collateral and lien](stage-05-cross-instrument-gates.md)
- [Stage 6 — Reputation and standing — collateral and lien](stage-06-reputation-and-standing.md)
- [Stage 7 — Observation and alerts — collateral and lien](stage-07-observation-and-alerts.md)
- [Stage 8 — Failure modes and recovery — collateral and lien](stage-08-failure-modes-and-recovery.md)
- [Stage 9 — Profit, invariants and repeatability — collateral and lien](stage-09-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
