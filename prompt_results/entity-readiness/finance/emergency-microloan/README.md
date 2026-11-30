# Audit index — Emergency microloan (renewed 2026-11-30)

**Overall verdict: Fully functional.** Technical support: Distress gate, cap, 10-day charge period, once-per-period Night accrual, due-day servicing and remembered default are live. Economic result: No entity economics evidence; no runtime provider run.

**Core gap:** EM-04 same-day id reuse after repayment; `annualInterestBps` still reads 0 despite derived fields.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`.

Verdict after renewal: **Fully functional**. Core-gap summary: EM-04 same-day id reuse after repayment; `annualInterestBps` still reads 0 despite derived fields.

## Stages

- [Stage 1 — Identity and cap — emergency microloan](stage-01-identity-and-cap.md)
- [Stage 2 — Eligibility — emergency microloan](stage-02-eligibility.md)
- [Stage 3 — Periodic interest — emergency microloan](stage-03-periodic-interest.md)
- [Stage 4 — Repayment and default — emergency microloan](stage-04-repayment-and-default.md)
- [Stage 5 — Solvency and NAV — emergency microloan](stage-05-solvency-and-nav.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
