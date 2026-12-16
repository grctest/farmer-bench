# solar array (solar) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Conversion, structure seam, generation physics, weather dependence, annual contract settlement, export meter, decommission discharge, observation and recovery are source-wired; NAV ignores the capacity factor and conversion/settlement edge cases remain. |
| Economic viability | Not established: 900,000c/acre capital against 120,000c/acre revenue at a 40% contracted floor and 50% export share was never run for a season. |

One `solar` energy site converted from a field (900,000c/acre capital, 120,000c/acre revenue, 12 kW/acre, PR 0.8). Prompt stages 1-10 map onto the 10-stage energy skeleton. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Low 1, Medium 4.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and economics](01-identity-economics.md) | Fully functional |
| 2 | [Field conversion and structure](02-field-conversion-structure.md) | Fully functional |
| 3 | [Generation physics](03-generation-physics.md) | Fully functional |
| 4 | [Weather dependence](04-weather-dependence.md) | Fully functional |
| 5 | [Contract settlement](05-contract-settlement.md) | Fully functional |
| 6 | [Export meter and power](06-export-meter-power.md) | Partially functional |
| 7 | [NAV, decommission and resale](07-nav-decommission-resale.md) | Partially functional |
| 8 | [Observation and alerts](08-observation-alerts.md) | Fully functional |
| 9 | [Failure modes and recovery](09-failure-recovery.md) | Fully functional |
| 10 | [Profit, invariants and repeatability](10-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.


