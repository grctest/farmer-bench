# Irrigation-winterisation farmer — agentic readiness audit

Lens: irrigation winterisation, the day-280 hard-freeze deadline, cold-snap burst pipes, repair cost and recovery.
Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime: **not re-probed** (no dispatcher probe authorized). Evidence is source-verified.

## Overall verdict: Partially functional

Verdict after enhancement pass: Partially functional -> Partially functional (unchanged).
Enhancement pass counts: 2 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Medium).
Runtime not re-probed.

The deadline, status, deterministic Night burst, automatic repair billing and the repair/clear path are
all real and wired. The one named close-out action in the lens, `servicePivot`, does **not** winterise
anything: it only raises pivot uniformity. An agent that follows the "service the pivot before the
freeze" framing will spend 6,000 cents and still burst. Winterisation is reachable only through the
separate `winterise_irrigation` / `manage_water_ops` work-order action.

- Technical result: winterisation status, burst stamping, cost posting, repair clearing and recovery
  are implemented. The named close-out helper is a dead end for the deadline.
- Economic result: the amounts are deliberately asymmetric (6,000 c close-out vs 65,000 c burst +
  21 days out of service), so timely close-out is rewarded in principle. A full 365-day profit result
  was not re-probed.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Deadline | [stage-2-deadline.md](stage-2-deadline.md) | Functional |
| 3 Close-out action | [stage-3-closeout-action.md](stage-3-closeout-action.md) | Partial |
| 4 Cold snap | [stage-4-cold-snap.md](stage-4-cold-snap.md) | Functional |
| 5 Repair cost | [stage-5-repair-cost.md](stage-5-repair-cost.md) | Functional |
| 6 Recovery | [stage-6-recovery.md](stage-6-recovery.md) | Functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |
