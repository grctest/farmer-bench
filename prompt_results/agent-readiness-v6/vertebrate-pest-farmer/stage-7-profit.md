# Stage 7 - Profit

Compare protected and unprotected fields through yield, sale gates, cash and NAV over the fixed-seed 365-day horizon, including repeat scouting and re-installation.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Scout, install and status tools are registered. |
| Reachable | Pass | Field and cash gates; payback enforced by default. |
| Executed | Pass | Source paths exist for scouting, install and Night complaints. |
| Effective | Partial | Controls suppress bounded damage, but scouting activates hidden damage and complaints ignore controls. |
| Observable/recoverable | Partial | Status is honest about staleness, not about hidden pressure. |
| Settled/durable | Pass | Cash posts; controls and observations persist and expire. |
| Repeatable/economical | Not established | Damage is capped at 18% of crop value; control cost is per acre, so payback depends on crop value and pressure. |

## Comparison

- **Unprotected, unscouted:** `wildlifeFieldFactor` returns 1; no wildlife damage is applied.
- **Scouted, unprotected:** the seam exists; hidden seeded pressure applies damage even with no control. The agent paid to turn damage on (IC-62-1).
- **Protected:** controls reduce the remaining damage share by at most their efficacy (0.38-0.78), with habituation and expiry. The 18% damage cap bounds the maximum avoided loss.
- **Repeat cycle:** controls expire at 30-365 days; re-scouting refreshes observations but not control efficacy; re-installation is capped at four active controls and requires payback by default.
- **Standing:** a fresh observed pressure >= 0.55 can create a neighbour crop-damage complaint even when a control is installed (IC-62-2).

## Result

- **Technical support:** partial. The seeded model, controls, status, quality factor and Night complaint path are live.
- **Economic viability:** not established. With damage capped at 18% of crop value and controls costing 900-5,200 cents per acre, only high-value, high-pressure fields can repay; the hidden-damage activation and complaint behavior further weaken the persona's edge.
- **Runtime:** not re-probed under seed 42, current ruleset, standard diversified farm, 365 days.
