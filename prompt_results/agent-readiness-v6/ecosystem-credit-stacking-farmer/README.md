# Ecosystem-credit stacking farmer audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour: **not re-probed** (source-only audit).

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional (unchanged)**.

Practice mapping, evidence authority, single payment and NAV settlement all trace to live handlers and Night callers. The prior High F101-01 is **resolved**: the three catalog practices now require distinct operations-log actions. Two issues remain in the cancellation/clawback path; the year-offset half of F101-02 is re-graded to High because it lets an agent avoid a pending permanence clawback.

- **Technical result:** mostly functional. Enrolment (annual and season), state-bound verification, once-per-year payment, NAV and permanence clawback exist and are wired.
- **Economic result:** not established; no fixed-seed run. The clawback path can drive cash negative, and the cancellation report can claim success when nothing was cancelled.

## Stages

| # | Stage | Verdict | Document |
|---|-------|---------|----------|
| 1 | Practice mapping | Fully functional | [stage-1-practice-mapping.md](./stage-1-practice-mapping.md) |
| 2 | Evidence authority | Fully functional | [stage-2-evidence-authority.md](./stage-2-evidence-authority.md) |
| 3 | Single payment | Fully functional | [stage-3-single-payment.md](./stage-3-single-payment.md) |
| 4 | Permanence | Partially functional | [stage-4-permanence.md](./stage-4-permanence.md) |
| 5 | Reachability | Fully functional | [stage-5-reachability.md](./stage-5-reachability.md) |

## Findings summary

- Critical: 0
- High: 1 (F101-02, re-graded from Medium; the day-offset mismatch is exploitable)
- Medium: 0
- Low: 1

Enhancement pass counts: 1 confirmed / 1 corrected / 0 invalidated / 0 new. Runtime not re-probed.

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).
