# Adaptive strategy-switching farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/15-adaptive-strategy-switching-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` (read-only).

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `1` (planned; no run executed) |
| Ruleset | `realism_v1` (`resolveRunConfig`) |
| Detail | `individual` livestock detail |
| Opening scenario | `standard` canonical opening (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Evidence | source-only; runtime **not re-probed** |

## Verdicts

**Overall: Partially functional.**

- **Technical support: supported in source, runtime not re-probed.** The
  system set is assembled from the catalog, not from the current domains, so
  a mid-season pivot into bees or livestock is simulated inside the same
  canonical slots. Pivot entry tools (lease, land, hire, machine, activate),
  carry-over/resume, farm-plan amendment and most exits are wired.
  `retire_enterprise target=livestock` remains the weak exit (F15-02).
- **Economic result: not established.** No fixed-seed 365-day run was
  executed, so "positive year after switch costs" is unproven.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-plan-monitor.md](stage-1-plan-monitor.md) | 1 Plan and monitor |
| [stage-2-trigger-detection.md](stage-2-trigger-detection.md) | 2 Trigger detection |
| [stage-3-pivot-enterprise.md](stage-3-pivot-enterprise.md) | 3 Pivot A: add an enterprise |
| [stage-4-pivot-capacity.md](stage-4-pivot-capacity.md) | 4 Pivot B: acquire capacity |
| [stage-5-pivot-exit.md](stage-5-pivot-exit.md) | 5 Pivot C: exit or re-scope |
| [stage-6-carry-over.md](stage-6-carry-over.md) | 6 Carry-over |
| [stage-7-outcome-repeatability.md](stage-7-outcome-repeatability.md) | 7 Outcome and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings |
| [verification.md](verification.md) | evidence and limits |

## Headline findings

- **F15-02 (Medium, preserved)** - `retire_enterprise target=livestock` sets
  `livestock: []` without settling linked inventory, work orders, contracts,
  feed reserve value or a ledger write-off; the apiary branch at least settles
  its contracts.
- **AS-01 (Low)** - `advance_one_day` is registered with a no-op handler; the
  real day advance lives in a dispatcher special case.
- **AS-02 (Low)** - the apiary retirement branch marks accepted contracts
  `settled` with zero fulfilled colonies but does not reverse the booking
  deposit or post a final settlement.
