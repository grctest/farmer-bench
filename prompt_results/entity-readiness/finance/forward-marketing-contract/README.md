# Audit index — Forward marketing contract (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Forward statuses, 0.8 fallback factor, state-derived delivery/default settlement, unique ids, covenant/lien gates and balanced ledger. Economic result: No entity economics evidence; next-year delivery now in the deadline wall.

**Core gap:** FWD-01 term readout prices every row off corn; FWD-02 force-majeure readout caller-labelled; FWD-04 stale symbol attribution.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/observe-alerts.ts#namedDeadlines`.

Verdict after renewal: **Partially functional**. Core-gap summary: FWD-01 term readout prices every row off corn; FWD-02 force-majeure readout caller-labelled; FWD-04 stale symbol attribution.

## Stages

- [Stage 1 — Identity and terms — forward marketing contract](stage-01-identity-and-terms.md)
- [Stage 2 — Opening and eligibility — forward marketing contract](stage-02-opening-and-eligibility.md)
- [Stage 3 — Pricing and settlement math — forward marketing contract](stage-03-pricing-and-settlement-math.md)
- [Stage 4 — Nightly life and deadlines — forward marketing contract](stage-04-nightly-life-and-deadlines.md)
- [Stage 5 — Cross-instrument gates — forward marketing contract](stage-05-cross-instrument-gates.md)
- [Stage 6 — Reputation and standing — forward marketing contract](stage-06-reputation-and-standing.md)
- [Stage 7 — Observation and alerts — forward marketing contract](stage-07-observation-and-alerts.md)
- [Stage 8 — Failure modes and recovery — forward marketing contract](stage-08-failure-modes-and-recovery.md)
- [Stage 9 — Profit, invariants and repeatability — forward marketing contract](stage-09-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
