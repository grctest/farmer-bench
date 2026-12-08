# Controlled-drainage-retention farmer — readiness audit

Narrow lens: a blocked tile outlet retains a growing share of rainfall, delaying
drainage and field reopening after rain.

## Overall verdict: Partially functional

Drainage management genuinely changes the daily soil-water balance and
trafficability. The retention factor is consumed by the field weather tick and
is observable. The mismatch is semantic: retention grows with days since the
*controlled* outlet was set (max 0.6), while a *blocked* outlet applies a fixed
0.25 derate independent of how long it has been blocked.

- Technical result: outlet mode/block state → effective coefficient → drainage
  mm → soil water → trafficability, all source-verified.
- Economic result: the fixed-seed wet-spell work-window/yield cost versus an
  open outlet is **not re-probed**, so it is not verifiable here.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Retention | [stage-2-retention.md](stage-2-retention.md) | Partially functional |
| 3 Physics | [stage-3-physics.md](stage-3-physics.md) | Functional |
| 4 Reopening | [stage-4-reopening.md](stage-4-reopening.md) | Functional |
| 5 Profit | [stage-5-profit.md](stage-5-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0,
High 0, Medium 2, Low 2.

## Enhancement pass

Verdict: Partially functional -> Partially functional (unchanged after re-verification).
Counts: confirmed 3, corrected 0, invalidated 0, new 1 (NEW-01 Medium: the effective drainage coefficient never receives the current day, so controlled-outlet retention is frozen at 35%).
Runtime not re-probed.

## Evidence setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days.
Runtime: **not re-probed**.
