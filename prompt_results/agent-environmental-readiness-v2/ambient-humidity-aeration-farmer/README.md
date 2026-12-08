# Ambient-humidity aeration farmer — agentic readiness audit

Lens: weather-driven aeration, equilibrium moisture, dryer fuel and heat-damage dockage.
Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime: **not re-probed** (no dispatcher probe authorized). Evidence is source-verified.

## Overall verdict: Partially functional -> Partially functional

Original verdict: Partially functional -> Enhanced verdict: Partially functional (re-verified; two new
findings added, neither changes the overall verdict).

Ambient humidity genuinely drives aeration through the public tool surface: daily relative humidity is
seeded from weather, the storage tool resolves aeration air from that weather and ignores caller
overrides, moisture moves exponentially toward equilibrium, and fan cost is charged. Heat damage is
real and docked. The gap is on the drying-cost side: when no persisted dryer exists, dryer fuel cost
collapses to zero, so drying is under-priced; and the engine aeration seam itself still trusts
caller-supplied air even though today's only tool caller sanitizes it.

- Technical result: humidity → equilibrium → moisture → fan cost → grade/value is live. Dryer fuel is
  conditional on persisted dryer state.
- Economic result: not re-probed.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Weather humidity | [stage-2-weather-humidity.md](stage-2-weather-humidity.md) | Functional |
| 3 Equilibrium | [stage-3-equilibrium.md](stage-3-equilibrium.md) | Functional |
| 4 Drying | [stage-4-drying.md](stage-4-drying.md) | Partial |
| 5 Heat damage | [stage-5-heat-damage.md](stage-5-heat-damage.md) | Functional (bean ceiling gap) |
| 6 Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## Enhancement pass

Re-verified both original findings against current source (2 confirmed, 0 corrected, 0 invalidated)
and added 2 new findings (NEW-01 Medium: dry-bean 35 C drying ceiling is dead on the live
`manage_storage` path; NEW-02 Low: the capacity-limited heat path values pre-shrink bushels). Runtime
not re-probed; all evidence is source-verified.
