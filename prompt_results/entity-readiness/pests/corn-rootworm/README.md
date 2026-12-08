# corn_rootworm entity audit

Entity: `corn_rootworm` (insect, hosts corn / corn_early, 10/30 °C, 550 degree-days,
2,600¢/acre control, 0.75 efficacy, 0.25 max loss).

Evidence setup for every claim: seed `42`, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime behaviour **not re-probed**
(no dispatcher probe authorized). Source-only audit.

## Overall verdict: Partially functional

- **Technical support: partially functional.** The profile, the live seeded
  pressure path, beneficial suppression, same-mode resistance, the spray
  threshold/resistance gate and the threshold alert are source-verified live.
  The degree-day pressure band is advisory-only and the harvest settlement path
  mis-attributes pressure (see findings).
- **Economic result: not established.** Economic viability is not runtime-probed.
  Source-derived arithmetic shows the profile loss is applied during the season
  via the stand quality floor (`pestQualityFloor`), but the harvest-time
  profile settlement prices the insect loss against an unrelated disease
  pressure. One seed cannot establish entity profitability.

## Documents

- [stage-01-03-identity-pressure-advisory.md](stage-01-03-identity-pressure-advisory.md) — stages 1–3
- [stage-04-06-settlement-treatment-loss.md](stage-04-06-settlement-treatment-loss.md) — stages 4–6
- [stage-07-08-resistance-beneficials.md](stage-07-08-resistance-beneficials.md) — stages 7–8
- [stage-09-11-observation-recovery-repeatability.md](stage-09-11-observation-recovery-repeatability.md) — stages 9–11
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Enhancement pass

Verdict: **Partially functional** (unchanged; no stage verdict changed). All 5 original findings
re-verified against current source: 5 confirmed, 0 corrected, 0 invalidated, 0 new. Counts: 5/0/0/0.
Runtime not re-probed; all dispositions are source-verified.
