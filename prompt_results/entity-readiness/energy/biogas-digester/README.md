# biogas digester (digester) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Head-count gate, capital posting, NAV-bearing structure, once-per-year flat revenue, digestate lot and soil application, observation and recovery are source-wired; the flat payment survives feedstock loss, the published NAV delta disagrees with computeNav, digestate bypasses manure setback/winter gates and settlement deadlines are thin. |
| Economic viability | Not established: 2,000,000c capital against a flat 1,000,000c/yr plus digestate value was never run for a season, and the flat payment is not tied to actual feedstock. |

One biogas facility: `digester` (2,000,000c capital, 1,000,000c/yr flat revenue, 100-head minimum, `digestate` byproduct). The herd and land receiving digestate are in scope only as the digester depends on them. Prompt stages 1-8 map onto the 10-stage energy skeleton with the last two stages covering failure and repeatability. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Low 1, Medium 3.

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


