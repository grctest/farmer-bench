# IPM threshold-scout farmer - agentic readiness audit

Overall verdict: **Partially functional -> Partially functional** (unchanged by
the enhancement pass: the mode-blind resistance gate still stands, and a new
Medium hidden-state defect was added). Technical support is mostly present; the
mode-blind resistance gate undermines the persona's rotation edge.

- Technical result: threshold scouting, pest-profile selection, spray booking,
  label gates, beneficial releases and settlement are all registered and wired
  to real engine mutations. One high-severity gate defect blocks mode rotation.
- Economic result: not established. No fixed-seed 365-day run was executed
  (runtime not re-probed); source arithmetic alone cannot prove profitability.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behavior: **not re-probed** (no
dispatcher probe authorized; `bun test`, check chain, model provider and lat
CLI not run).

Evidence labels used: **source-verified** (file:line), **committed-artifact**,
**runtime-probed**, **historical**. Nothing here is runtime-probed.

## Enhancement pass

Re-verified against current source: 5 original findings -> 4 confirmed, 1
corrected (F-40-1 scope), 0 invalidated; 1 new finding (NEW-01, Medium: stale
persisted `infectionPressure`). Verdict unchanged.

## Stage index

| Stage | Document | Gate summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | functional (read-only) |
| 2 Scouting | [stage-2-scouting.md](stage-2-scouting.md) | functional |
| 3 Thresholds | [stage-3-thresholds.md](stage-3-thresholds.md) | functional, advisory pressure is live |
| 4 Treatment | [stage-4-treatment.md](stage-4-treatment.md) | functional with a high-severity resistance-gate defect |
| 5 Alternatives | [stage-5-alternatives.md](stage-5-alternatives.md) | partially functional (beneficials do not stack) |
| 6 Trajectory | [stage-6-trajectory.md](stage-6-trajectory.md) | partially functional (projection is advisory-only) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | not verifiable (source-only) |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
