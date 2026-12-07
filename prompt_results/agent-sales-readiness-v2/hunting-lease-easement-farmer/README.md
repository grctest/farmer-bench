# Hunting-lease-easement farmer — audit index

Narrow sales lens: annual conservation easements and hunting leases pay into named ledger accounts, remove acres from cropping, enforce duty days and claw back on early exit.

- **Overall verdict: Fully functional** (with bounded-economics caveats)
- **Technical result:** enrollment, acre removal, duty enforcement, termination clawback, alerts and NAV are all wired to live callers.
- **Economic result:** real cash and NAV; the main caveat is that the full annual payment is booked at enrollment even though the term expires at the year boundary, so a late-season enrollment is over-paid, and partial enrollments are not fully fenced from whole-field planting.

Evidence setup (not re-probed): seed 42 (shared brief; prompt example `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Links

- [Stage 1 — Orientation](./stage-1-orientation.md)
- [Stage 2 — Enrollment](./stage-2-enrollment.md)
- [Stage 3 — Acre removal](./stage-3-acre-removal.md)
- [Stage 4 — Termination](./stage-4-termination.md)
- [Stage 5 — Outcome](./stage-5-outcome.md)
- [Findings and fixes](./findings-and-fixes.md)
- [Verification](./verification.md)

Finding counts: Critical 0 · High 0 · Medium 2 · Low 1.
