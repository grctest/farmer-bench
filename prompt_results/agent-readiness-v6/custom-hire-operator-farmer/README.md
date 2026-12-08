# Custom-hire operator audit (selling field services)

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon. Source-only audit; runtime **not re-probed** (no dispatcher probe authorized).

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged). The service surface exists (contractor market, quoting, accepting custom jobs, contractor bookings, machinery/fuel/shop, reputation/community), and revenues and liabilities post to the ledger. But the custom-job revenue path is caller-driven: `accept_custom_job` lets the caller declare `completed`/`daysLate` (defaulting to completed) and pays immediately, and published offers regenerate with sliding deadlines. Delivery is not what pays.

- Technical result: **Partially functional**.
- Economic result: **Not established** (no fixed-seed 365-day run).

## Enhancement pass

Re-verified all four original findings against current source: 4 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Medium: the ancillary phase cap is applied per call in `accept_custom_job` instead of cumulatively per phase). Verdict unchanged; details in `findings-and-fixes.md` and `verification.md`.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 2 |

(The Medium count includes NEW-01 from the enhancement pass.)

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Capital](stage-2-capital.md)
3. [Booking](stage-3-booking.md)
4. [Delivery](stage-4-delivery.md)
5. [Revenue](stage-5-revenue.md)
6. [Standing](stage-6-standing.md)
7. [Profit](stage-7-profit.md)

## Evidence basis

Source under `src/farmbench` read directly; docs under `lat.md/` (non-test) plus README/CHANGELOG. No tests, check chain, provider or lat CLI were run.
