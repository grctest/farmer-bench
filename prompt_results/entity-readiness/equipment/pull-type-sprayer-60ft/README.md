# The pull-type sprayer (60 ft) (sprayer_pull_60ft) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Power gate, spray work order, label/PHI/REI/plant-back/buffer gates, 180-day calibration consequences with chemical consumption, wear, repair, lay-up, auction and recovery are source-wired; the chemical/water tank buffer and two small sprayer accounting gaps remain. |
| Economic viability | Not established: a used purchase mints NAV about 59% below its 1,155,000c price, and no fixed-seed spraying year was executed. |

One machine entity: `sprayer_pull_60ft`, T1 tractor-drawn implement, `spray`, 75 hp required, 18.3 m, 7 ac/h, 7-day lead; opening fleet condition 60 with an 800,000c resale anchor. Chemical labels, weather and crop effect are in scope only as spraying depends on them. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Low 2, Medium 3.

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


