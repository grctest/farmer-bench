# Hunting-lease-easement farmer — audit index

Narrow sales lens: annual conservation easements and hunting leases pay into named ledger accounts, remove acres from cropping, enforce duty days and claw back on early exit.

- **Overall verdict: Fully functional** (with bounded-economics caveats)
- **Technical result:** enrollment, acre removal, duty enforcement, termination clawback, alerts are all wired to live callers, and the NAV bucket is published (as an audit line outside the NAV total).
- **Economic result:** real cash; the `landEnterprise` NAV bucket is excluded from the NAV total, so the enterprise moves NAV only through cash. The main caveat is that the full annual payment is booked at enrollment even though the term expires at the year boundary, so a late-season enrollment is over-paid, and partial enrollments are not fully fenced from whole-field planting.

Evidence setup (not re-probed): seed 42 (shared brief; prompt example `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

- **Original verdict -> enhanced verdict: Fully functional (with bounded-economics caveats) -> Fully functional (with bounded-economics and clawback-collection caveats).**
- Re-verified against current source (no probe): 3 confirmed, 0 corrected, 0 invalidated,
  1 new (NEW-01, Medium: a duty-breach clawback is truncated to available cash and the
  remainder is forgiven).
- Correction in stage 5: the `landEnterprise` NAV bucket is an audit line excluded from the
  NAV total, so the enrollment affects NAV only through cash.

## Links

- [Stage 1 — Orientation](./stage-1-orientation.md)
- [Stage 2 — Enrollment](./stage-2-enrollment.md)
- [Stage 3 — Acre removal](./stage-3-acre-removal.md)
- [Stage 4 — Termination](./stage-4-termination.md)
- [Stage 5 — Outcome](./stage-5-outcome.md)
- [Findings and fixes](./findings-and-fixes.md)
- [Verification](./verification.md)

Finding counts: Critical 0 · High 0 · Medium 2 · Low 1 (original) -> Critical 0 · High 0 · Medium 3 · Low 1 (enhanced, +NEW-01).
