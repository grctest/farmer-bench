# Paid-information-portfolio farmer - FarmBench audit

Narrow strategy: buy sensors/subscriptions, submit forecasts and run strip trials to convert information into better marketing and agronomy decisions.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behavior was **not re-probed** (no dispatcher probe authorized).

## Overall verdict: Partially functional -> Partially functional (enhanced verdict unchanged)

Enhancement pass: 3 confirmed (F110-01, F110-02, F110-03), 0 corrected, 0 invalidated, 0 new.

Technical result: information assets are purchasable, priced, persisted and noise-reducing, and forecasts are scored. Economic result: the improved view has **no settled payoff** - no handler turns sensor/subscription fidelity or strip-trial confidence into a state-priced sale-timing or input decision, so the portfolio cannot be shown to beat its cost.

## Documents

- [stage-1-portfolio-purchase.md](stage-1-portfolio-purchase.md) - buying and binding sensors/subscriptions
- [stage-2-fidelity.md](stage-2-fidelity.md) - noise multipliers change the view, not truth
- [stage-3-forecast-skill.md](stage-3-forecast-skill.md) - forecast submission and scoring
- [stage-4-trial-inference.md](stage-4-trial-inference.md) - strip-trial confidence interval
- [stage-5-settlement.md](stage-5-settlement.md) - cost posting, NAV reconciliation and payoff
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings
- [verification.md](verification.md) - what was and was not verified

## Finding counts

Critical 0 - High 1 - Medium 1 - Low 1.
