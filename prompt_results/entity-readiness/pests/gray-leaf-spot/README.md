# gray_leaf_spot entity audit

Entity: `gray_leaf_spot` (disease, hosts corn / corn_early, 10/30 °C, 480
degree-days, 12 h wetness threshold, 3,000¢/acre control, 0.65 efficacy,
0.18 max loss).

Evidence setup: seed `42`, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour **not re-probed**.
Source-only audit.

## Overall verdict: Partially functional -> **Partially functional** (unchanged after the enhancement pass)

Enhancement pass: 5 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01).
See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

- **Technical support: partially functional.** The wetness-driven infection
  pressure is a live path into the stand and the harvest grade
  (`diseaseSeverityYieldFactor` with the profile's max loss). The degree-day
  pressure band is advisory-only; no beneficial targets this disease.
- **Economic result: not established.** Not runtime-probed. The disease loss is
  applied to the lot value, but 3,000¢/acre treatment economics and a 365-day
  season outcome are not reconciled at runtime.

## Documents
- [stage-01-03-identity-pressure-advisory.md](stage-01-03-identity-pressure-advisory.md)
- [stage-04-06-settlement-treatment-loss.md](stage-04-06-settlement-treatment-loss.md)
- [stage-07-08-resistance-beneficials.md](stage-07-08-resistance-beneficials.md)
- [stage-09-11-observation-recovery-repeatability.md](stage-09-11-observation-recovery-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
