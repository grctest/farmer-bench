# Irrigation winterisation — agent-readiness audit

Lens: irrigation winterisation and frozen pipes; closing the system before the deadline so a
cold snap cannot burst pipes. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The deadline, status tool, winterise action, deterministic Night burst, 65,000c repair and irrigation lock are all live; the pivot-service action does not winterise, and there is no paired priced lens.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_winterisation_status` publishes standing, deadline, days left, burst cost. |
| 2 | Deadline | [02-deadline.md](02-deadline.md) | Day 280; overdue is derived from the clock. |
| 3 | Close-out action | [03-close-out-action.md](03-close-out-action.md) | `winterise_irrigation` stamps the field; `servicePivot` does not. |
| 4 | Cold snap | [04-cold-snap.md](04-cold-snap.md) | Night burst is deterministic when overdue and freezing. |
| 5 | Repair cost | [05-repair-cost.md](05-repair-cost.md) | 65,000c repair, once, through the agronomy charge. |
| 6 | Recovery | [06-recovery.md](06-recovery.md) | Burst blocks irrigation for 21 days until repaired. |
| 7 | Profit | [07-profit.md](07-profit.md) | No paired winterise-vs-neglect lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
