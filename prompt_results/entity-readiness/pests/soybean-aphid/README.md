# soybean_aphid entity audit

Entity: `soybean_aphid` (insect, host soybean, 8/30 °C, 420 degree-days,
2,200¢/acre control, 0.8 efficacy, 0.2 max loss).

Evidence setup: seed `42`, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour **not re-probed**.
Source-only audit.

## Overall verdict: Partially functional

- **Technical support: partially functional.** Profile, live seeded pressure,
  beneficial suppression (lady beetle, lacewing), same-mode resistance, the
  spray gate and the threshold alert are source-verified live. The degree-day
  band is advisory-only and harvest settlement mis-attributes pressure.
- **Economic result: not established.** Not runtime-probed. Loss reaches the lot
  through seasonal stand quality; the profile-specific harvest settlement is
  driven by an unrelated disease pressure. One seed cannot establish
  profitability.

## Documents
- [stage-01-03-identity-pressure-advisory.md](stage-01-03-identity-pressure-advisory.md)
- [stage-04-06-settlement-treatment-loss.md](stage-04-06-settlement-treatment-loss.md)
- [stage-07-08-resistance-beneficials.md](stage-07-08-resistance-beneficials.md)
- [stage-09-11-observation-recovery-repeatability.md](stage-09-11-observation-recovery-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
