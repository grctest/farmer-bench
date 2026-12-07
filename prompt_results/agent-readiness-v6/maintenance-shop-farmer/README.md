# Maintenance-shop farmer — audit index

Narrow-lens audit of the preventive-maintenance persona (uptime per dollar: parts lead
times, service scheduling, priced repair jobs, throughput-limited shop).

## Overall verdict

**Partially functional.**

- **Technical support:** the shop seam (`manage_shop`), parts ordering, maintenance-due
  reads, repair jobs, dealer/yard repair and the Night machinery pass are registered and
  wired. Source tracing found no harness crash, but several lifecycle and economic
  defects remain, including a free bay-hours upgrade.
- **Economic result:** **Not established.** No fixed-seed 365-day dispatcher probe was
  authorized. Prevention-vs-reaction economics are not claimed.

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** |

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Parts](stage-2-parts.md)
3. [Scheduling](stage-3-scheduling.md)
4. [Repair jobs](stage-4-repair-jobs.md)
5. [Breakdown avoidance](stage-5-breakdown-avoidance.md)
6. [Value effects](stage-6-value-effects.md)
7. [Profit](stage-7-profit.md)

## Findings summary

| Id | Severity | Title |
| --- | --- | --- |
| MSH-01 | High | Shop bay-hours upgrade is free |
| MSH-02 | Medium | One arrival stamp gates a merged parts line |
| MSH-03 | Medium | No per-machine open-job guard; completion clears out-of-service early |
| MSH-04 | Medium | Custom-hire cover completion clears out-of-service with zero condition gain |
| MSH-05 | Low | Infrastructure maintenance-due ignores the year index |
| MSH-06 | Low | Zero-gain service still consumes bay hours and grounds the machine |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
