# Conservation easement (land enterprise) — audit index

Entity: the `conservation_easement` land enterprise.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. No dispatcher probe authorized; runtime is
**not re-probed**.

## Overall verdict

- **Fully functional** (technical), with three Low findings.
- **Technical support:** the enterprise row, the enrollment/termination/duty
  tools, acre removal from planting and harvest, state-derived payment, unique
  id, duplicate guard, one-time clawback on exit and on breach, and NAV
  exclusion (to avoid double counting cash) are all present and wired.
- **Economic result:** the annual payment is `acres * 6_500¢` and 20% is clawed
  back on early exit or duty breach. No seed-based margin is claimed.

## Documents

- [stage-01-catalog-identity.md](stage-01-catalog-identity.md)
- [stage-02-acres-removed.md](stage-02-acres-removed.md)
- [stage-03-enrollment.md](stage-03-enrollment.md)
- [stage-04-payment.md](stage-04-payment.md)
- [stage-05-exit-clawback.md](stage-05-exit-clawback.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 · High 0 · Medium 0 · Low 3
