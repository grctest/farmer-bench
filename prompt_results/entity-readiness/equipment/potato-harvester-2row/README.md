# The potato harvester (2-row trailed) (potato_harvester_2row) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | `[potato]` scope gate, cure/quality settlement, storage capacity, wear, repair, lay-up, auction and recovery are source-wired; there is no potato-lift contractor service and the full-store preflight is bushel-only. |
| Economic viability | Not established: a used purchase mints NAV about 59% below its 3,570,000c price, the 35-day lead is long, and no fixed-seed lifting year was executed. |

One machine entity: `potato_harvester_2row`, specialist T2 tractor-drawn harvester, `harvest`, crop scope `[potato]`, 150 hp required, 1.8 m, 2 ac/h, 35-day lead, absent from the opening fleet. Curing, storage and custom hire are in scope only as lifting depends on them. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Medium 4.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility (power, mount, crop scope, headers/options)](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions (trafficability, mud, frost, wear, fuel)](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration: best and worst](04-settings-calibration.md) | Partially functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Partially functional |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.


