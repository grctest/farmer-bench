# Storm-outage automation farmer — readiness audit

Narrow lens: storm-driven grid outages, keeping critical systems running while
standing automation rules stop safely. Fixed setup: seed 42, current ruleset,
"standard diversified farm", 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional.** The outage model is real and closed: reporting cuts
the grid, the generator burns fuel nightly, automation rules skip when power is
unavailable, outages are bounded and expire, and storm/compound campaigns inject
outage steps. What is missing is the economic lens: the agent sees only the
current day's power state, not a season projection of outage cost.

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

### Enhancement pass

Re-verified against current source: 2 findings confirmed, 1 corrected (H1: the cited `powerSystemSummary` no longer exists; its current owner is `powerLoadSheddingPolicy` at `power-system.ts:741-756`), 0 invalidated, 0 new. No runtime probe; runtime not re-probed.

## Technical vs economic result

- Technical: outage reporting, fuel burn, automation skip and recovery are all
  source-verified live.
- Economic: fuel and skipped work have real cost, but there is no 365-day
  projection, so continuity cannot be planned against expected outage loss.

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Outage report | [stage-2-outage-report.md](stage-2-outage-report.md) | Fully functional |
| 3 Fuel burn | [stage-3-fuel-burn.md](stage-3-fuel-burn.md) | Fully functional |
| 4 Automation skip | [stage-4-automation-skip.md](stage-4-automation-skip.md) | Fully functional |
| 5 Compound disaster | [stage-5-compound-disaster.md](stage-5-compound-disaster.md) | Fully functional |
| 6 Recovery | [stage-6-recovery.md](stage-6-recovery.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Findings summary

1 High, 1 Medium, 1 Low. See [findings-and-fixes.md](findings-and-fixes.md);
method in [verification.md](verification.md).
