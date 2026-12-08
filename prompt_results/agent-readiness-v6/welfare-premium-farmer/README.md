# Welfare-premium farmer - agentic readiness audit

Persona: a welfare-certified seller whose edge is the premium - meeting welfare standards, humane
stocking, gentle transport and documented husbandry so every sale earns the top band - played for a
full 365-day season through the public tool surface.

## Overall verdict

**Partially functional -> Partially functional (unchanged).**

- **Technical result:** the welfare tech tree is exposed and effective as a *price signal*.
  `herdWelfare` derives a score from persisted space, housing, health, bedding, SCC, care and
  procedure signals; `welfarePremiumMultiplier` prices every major outlet; `transportWelfare` drives
  shrink, mortality and a processor welfare floor; care ledgers, housing capacity and dystocia Night
  paths are live. The minimum standard is not, however, a sale gate at the primary live-head and
  product outlets - only the price multiplier applies there.
- **Economic result:** **not verifiable** from source. The premium is capped at +8% and the
  below-standard penalty bottoms at -10%, so the economic edge is narrow relative to care/housing
  cost; a profitable welfare season was not probed (no dispatcher probe authorized).

## Fixed evidence setup

- Seed: 42 (not re-probed)
- Ruleset: current ruleset in the workspace
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (source-only; no `bun test`, check chain, provider, or dispatcher).

## Stage documents

| # | Stage | Document | Result |
|---|-------|----------|--------|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 | Care ledgers | [stage-2-care-ledgers.md](stage-2-care-ledgers.md) | Functional |
| 3 | Housing and stocking | [stage-3-housing-stocking.md](stage-3-housing-stocking.md) | Functional |
| 4 | Husbandry | [stage-4-husbandry.md](stage-4-husbandry.md) | Functional |
| 5 | Transport | [stage-5-transport.md](stage-5-transport.md) | Functional |
| 6 | Premium settlement | [stage-6-premium-settlement.md](stage-6-premium-settlement.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (source) |

## Findings summary

Ranked detail in [findings-and-fixes.md](findings-and-fixes.md).

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 2 -> 3 |
| Low | 2 |

## Enhancement pass

All four original findings re-verified against current source: 3 confirmed, 1 corrected
(WP-50-D: the farm flag is an all-herds minimum, not a head-weighted average), 0 invalidated,
1 new (NEW-01 Medium: welfare space score ignores assigned housing capacity). Verdict
unchanged; runtime not re-probed.
