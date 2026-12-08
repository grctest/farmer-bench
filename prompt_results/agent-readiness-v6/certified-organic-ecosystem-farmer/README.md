# Certified-organic + ecosystem-services farmer audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour: **not re-probed** (source-only audit; no dispatcher probe authorized).

## Overall verdict: Partially functional -> Partially functional (verdict unchanged)

Technical support for certification, records, certified sale, ecosystem credits and FSA/CRP programs is largely implemented and wired. The narrow strategy is only partly functional because the flagship multi-year `organic` certification cannot complete inside a 365-day run; only the reduced-premium `organic_transitional` profile pays in-season.

- **Technical result:** certification enrolment, record filing, seeded audit, premium resolution across every crop outlet, ecosystem enrolment/verification/settlement/NAV and FSA/CRP Night settlement all trace to live handlers and Night callers (source-verified). A critical economic defect was not found in this loop; two Medium and two Low were.
- **Economic result:** not established. Source arithmetic proves the 18% organic premium is unreachable this run. Transitional organic (9%) and ecosystem credits are the only in-season levers. No fixed-seed 365-day profitability run was executed.

Enhancement pass: F09-01 and F09-02 were re-confirmed against current source; two new findings were added in the ecosystem clawback path (NEW-01: the cancel handler and the pending-clawback preview disagree on years held; NEW-02: a no-op cancellation is reported as cancelled). Counts: **2 confirmed / 0 corrected / 0 invalidated / 2 new**. Runtime not re-probed.

## Stages

| # | Stage | Verdict | Document |
|---|-------|---------|----------|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](./stage-1-orientation.md) |
| 2 | Certification | Partially functional | [stage-2-certification.md](./stage-2-certification.md) |
| 3 | Records | Fully functional | [stage-3-records.md](./stage-3-records.md) |
| 4 | Certified sale | Fully functional | [stage-4-certified-sale.md](./stage-4-certified-sale.md) |
| 5 | Ecosystem credits | Partially functional (clawback accounting; enhancement pass) | [stage-5-ecosystem-credits.md](./stage-5-ecosystem-credits.md) |
| 6 | Programs and filings | Fully functional | [stage-6-programs-and-filings.md](./stage-6-programs-and-filings.md) |
| 7 | Profit | Partially functional | [stage-7-profit.md](./stage-7-profit.md) |

## Findings summary

- Critical: 0
- High: 0
- Medium: 2 (F09-01, NEW-01)
- Low: 2 (F09-02, NEW-02)

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).
