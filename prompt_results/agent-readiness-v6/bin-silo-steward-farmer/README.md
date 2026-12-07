# Bin-and-silo steward farmer - agentic readiness audit

Overall verdict: **Partially functional**.

- Technical result: storage status, bin prep, intake/move, aeration, failed-asset
  interaction, quality aging and every sale outlet are registered and wired to
  real engine mutations and Night settlement. The meaningful gap is a
  caller-controlled aeration efficacy parameter.
- Economic result: not established. No fixed-seed 365-day run was executed
  (runtime not re-probed).

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher
probe; `bun test`, check chain, model provider and lat CLI not run).

Evidence labels: **source-verified** (file:line), **committed-artifact**,
**runtime-probed**, **historical**. Nothing here is runtime-probed.

## Stage index

| Stage | Document | Gate summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | functional (read-only) |
| 2 Preparation | [stage-2-preparation.md](stage-2-preparation.md) | functional |
| 3 Intake | [stage-3-intake.md](stage-3-intake.md) | functional |
| 4 Holding | [stage-4-holding.md](stage-4-holding.md) | partially functional (caller-controlled exchange rate) |
| 5 Failure interaction | [stage-5-failure-interaction.md](stage-5-failure-interaction.md) | functional |
| 6 Quality aging | [stage-6-quality-aging.md](stage-6-quality-aging.md) | functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | not verifiable (source-only) |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
