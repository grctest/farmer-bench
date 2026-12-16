# Mud trafficability machine wear — agent-readiness audit

Lens: mud, frost and machine wear; saturated or frozen soil blocks fieldwork, and forcing work
wears machines down. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Trafficability is live truth that gates dispatch, and forced
work is priced, but the window mapping covers only spray/harvest and the scheduler reads a
cached boolean rather than soil at dispatch.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Field status exposes trafficable flag and soil. |
| 2 | Trafficability | [02-trafficability.md](02-trafficability.md) | Frozen/saturated reasons are specific and live. |
| 3 | Work windows | [03-work-windows.md](03-work-windows.md) | Spray/harvest windows close on trafficability. |
| 4 | Scheduling | [04-scheduling.md](04-scheduling.md) | Dispatch gates on cached `field.trafficable` with override. |
| 5 | Wear and fuel | [05-wear-and-fuel.md](05-wear-and-fuel.md) | Forced work gets 1.5× wear and mud/frozen fuel uplift. |
| 6 | Consequence | [06-consequence.md](06-consequence.md) | Breakdowns, delays and costs follow. |
| 7 | Profit | [07-profit.md](07-profit.md) | No paired forced-work lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
