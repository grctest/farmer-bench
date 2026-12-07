# Stage 7 - Profit

Compare tiled, neglected, blocked-outlet and repaired fields through workable days, yield, sale gates, maintenance/repair cash, capital value and NAV.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Install, operate, repair and status tools exist. |
| Reachable | Pass | Cash and a field are the main gates. |
| Executed | Pass | Source paths exist for install, outlet, blowout, repair and Night upkeep. |
| Effective | Partial | Water removal and trafficability work; capital is not valued. |
| Observable/recoverable | Pass | Status and alerts name the next tool. |
| Settled/durable | Partial | Cash/ledger agree; NAV does not include tile capital. |
| Repeatable/economical | Not viable on NAV | Full capital cost with no NAV asset. |

## Comparison

- **Tiled:** pays `acres * 95,000` cents (default), gains bounded drainage, trafficability and waterlogging relief. Cash and NAV fall by the full cost because no tile asset enters `computeNav` (IC-63-3).
- **Neglected:** no install cost; drainage condition decays 0.015/year to a 0.35 floor (`src/farmbench/engine/tile-drainage.ts:601-615`), and blowouts can throttle to 15%.
- **Blocked outlet:** effective coefficient is 25% of design (`185-203`), but ponding relief still uses design (IC-63-2).
- **Repaired:** pays 8% of install cost per blowout (`559-569`) and restores condition to at least 0.9; the repair cost is also absent from NAV.
- **Maintenance:** annual tile and waterway maintenance are charged on the Night seam (`drainageNightEffects`, `766-774`), adding cost without a capital asset.

## Result

- **Technical support:** partial. Installation, outlet control, blocking, blowout, repair, infrastructure derate and soil-water effects are live.
- **Economic viability:** not viable on NAV as implemented. A $950/acre capital spend (plus repairs and maintenance) posts to a ledger account that `computeNav` does not price, so the persona's main asset is missing from its score. Even if the physical yield benefit exists, NAV cannot show it.
- **Runtime:** not re-probed under seed 42, current ruleset, standard diversified farm, 365 days.
