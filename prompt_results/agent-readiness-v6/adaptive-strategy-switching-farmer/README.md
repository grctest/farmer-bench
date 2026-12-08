# Adaptive strategy-switching farmer audit

Narrow scenario: an adaptive farmer who changes strategy mid-season in response to weather, market, program or loss signals.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized).

## Overall verdict

**Partially functional.**

- Verdict: original verdict -> enhanced verdict: **Partially functional -> Partially functional**.
- **Enhancement pass:** 1 confirmed, 0 corrected, 0 invalidated, 0 new.
- Technical support: plan/monitor, trigger reads, adding an enterprise, acquiring capacity and carry-over resume are all present and wired. The exit/re-scope pivot for livestock is not settled: `retire_enterprise target=livestock` clears herds without settling linked inventory, work orders or contracts, unlike the apiary branch.
- Economic result: **not established**. Switch costs, carry-over costs and post-pivot profitability were not runtime-probed.

## Stage index

| Stage | Document |
| --- | --- |
| 1. Plan and monitor | [stage-plan-monitor.md](stage-plan-monitor.md) |
| 2. Trigger detection | [stage-trigger-detection.md](stage-trigger-detection.md) |
| 3. Pivot A: add enterprise | [stage-pivot-add.md](stage-pivot-add.md) |
| 4. Pivot B: acquire capacity | [stage-pivot-capacity.md](stage-pivot-capacity.md) |
| 5. Pivot C: exit/re-scope | [stage-pivot-exit.md](stage-pivot-exit.md) |
| 6. Carry-over | [stage-carry-over.md](stage-carry-over.md) |
| 7. Outcome and repeatability | [stage-outcome-repeatability.md](stage-outcome-repeatability.md) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 1 Medium.

## Verification

See [verification.md](verification.md).
