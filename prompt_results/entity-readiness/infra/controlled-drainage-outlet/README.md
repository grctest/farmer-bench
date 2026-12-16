# controlled drainage outlet (infrastructure asset entity) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Outlet mode/blocked state, retention, effective drainage coefficient, trafficability, service derate and blowout probability share one persisted field state and are projected by the tool and observation; the controlled-versus-free yield/work-window comparison has no fixed-seed evidence. |
| Economic viability | Not established: no fixed-seed controlled-vs-free outlet comparison measures the retained-water benefit against leaching. |

One infrastructure entity: the controlled drainage outlet and its blocked state on a tile-drained field. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Medium 1.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and prerequisite](01-identity-prerequisite.md) | Fully functional |
| 2 | [Set outlet](02-set-outlet.md) | Fully functional |
| 3 | [Block](03-block.md) | Fully functional |
| 4 | [Physics](04-physics.md) | Fully functional |
| 5 | [Consequence](05-consequence.md) | Partially functional |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.


