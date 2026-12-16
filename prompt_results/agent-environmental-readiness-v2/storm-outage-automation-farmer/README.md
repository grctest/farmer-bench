# Storm-outage automation — agent-readiness audit

Lens: storm-driven grid outages; keeping critical systems running while standing automation
rules stop safely. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Outages are real state, burn real fuel cash and really skip
automation; the gaps are a caller-controlled outage extension and no paired continuity lens.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_power_status` exposes grid, fuel, load, paused automation. |
| 2 | Outage report | [02-outage-report.md](02-outage-report.md) | `report_grid_outage` is bounded per call but extendable repeatedly. |
| 3 | Fuel burn | [03-fuel-burn.md](03-fuel-burn.md) | `advancePowerNight` burns load-based litres and posts a cash debit. |
| 4 | Automation skip | [04-automation-skip.md](04-automation-skip.md) | Rules record `power_unavailable` and emit notices. |
| 5 | Compound disaster | [05-compound-disaster.md](05-compound-disaster.md) | Campaign steps cut the grid and open an incident. |
| 6 | Recovery | [06-recovery.md](06-recovery.md) | Grid restores at zero remaining days; fuel reserve is accounted. |
| 7 | Profit | [07-profit.md](07-profit.md) | No storm-continuity profit lens; 1-day power proxy only. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
