# Audit index — Futures position (renewed 2026-11-30)

**Overall verdict: Fully functional.** Technical support: Standing-aware floor readout, cross-year expiry deadlines and max(0, margin+P&L) settlement with payables are live. Economic result: No entity economics evidence; no runtime provider run.

**Core gap:** FUT-03 underscore constants are aliases, not a second authority.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries`.

Verdict after renewal: **Fully functional**. Core-gap summary: FUT-03 underscore constants are aliases, not a second authority.

## Stages

- [Stage 1 — Identity and terms — futures position](stage-01-identity-and-terms.md)
- [Stage 2 — Opening and eligibility — futures position](stage-02-opening-and-eligibility.md)
- [Stage 3 — Pricing and settlement math — futures position](stage-03-pricing-and-settlement-math.md)
- [Stage 4 — Nightly life and deadlines — futures position](stage-04-nightly-life-and-deadlines.md)
- [Stage 5 — Cross-instrument gates — futures position](stage-05-cross-instrument-gates.md)
- [Stage 6 — Reputation and standing — futures position](stage-06-reputation-and-standing.md)
- [Stage 7 — Observation and alerts — futures position](stage-07-observation-and-alerts.md)
- [Stage 8 — Failure modes and recovery — futures position](stage-08-failure-modes-and-recovery.md)
- [Stage 9 — Profit, invariants and repeatability — futures position](stage-09-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
