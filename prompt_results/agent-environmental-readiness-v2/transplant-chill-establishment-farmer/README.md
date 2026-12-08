# Transplant-chill establishment farmer — readiness audit

Narrow lens: cold nights at transplanting cut the establishment bonus banked
when a nursery plug is moved into the field.

## Overall verdict: Partially functional

The hand-off tool exists, consumes one plug batch exactly once, and the
establishment bonus reaches stand population and yield/NAV. The chill pricing is
crude: `transplantWeatherFactor` maps night minimum to three bands (1 / 0.95 /
0.9) and is regime-blind (no climate regime passed to the weather resolver).
Observation exposes counts and health, not the factor or the night temperature.

- Technical result: batch → weather factor → field bonus/health → population →
  yield is source-verified.
- Economic result: the fixed-seed cold-night vs warm counterfactual is **not
  re-probed**, so it is not verifiable here.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Weather factor | [stage-2-weather-factor.md](stage-2-weather-factor.md) | Partially functional |
| 3 Hand-off | [stage-3-handoff.md](stage-3-handoff.md) | Functional |
| 4 Stage consequence | [stage-4-stage-consequence.md](stage-4-stage-consequence.md) | Functional |
| 5 Profit | [stage-5-profit.md](stage-5-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0,
High 0, Medium 1, Low 2.

Enhancement pass: 3 confirmed · 0 corrected · 0 invalidated · 0 new. Verdict unchanged
(**Partially functional**): the band/regime-blindness and the missing chill readout were
re-verified in current source; only the economics remain unprobed.

## Evidence setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days.
Runtime: **not re-probed**.
