# power export meter (power_export_meter) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Meter crediting from site settlement, the 8c/kWh quote, once-only settlement, lien gate, grid-down refusal and status disclosure are source-wired; the export receivable is not priced into NAV and has no settlement prompt or deadline. |
| Economic viability | Not established: metered kWh x 0.5 x 8c/kWh was never reconciled against posted cash for a season. |

One financial entity: the power export meter (`POWER_EXPORT_CENTS_PER_KWH` 8, `POWER_BUY_CENTS_PER_KWH` 8, `ENERGY_GRID_EXPORT_SHARE` 0.5). Solar/wind sites are in scope only as the upstream source of metered kWh; there is no purchasable meter asset. Prompt stages 1-9 map onto the 10-stage energy skeleton. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Medium 2.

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


