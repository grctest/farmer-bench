# The combine (used class 7) (combine_class7) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Header matching, concave/fan/speed loss, grain-tank unload, wear, service, repair, lay-up, auction and recovery are source-wired; the opening resale stamp disagrees with the appraisal basis and cold exposure is uncapped. |
| Economic viability | Not established: opening NAV carries 5,500,000c resale while the condition-60/4,100-h sale quote is roughly 825,000c, and no fixed-seed harvest year was executed. |

One machine entity: `combine_class7`, tier T1, 4 ac/h, 32 L/h, 500 L tank, 350 bu grain tank, capabilities `harvest`, `unload_grain` and `transport_machine`; opening fleet condition 60 at 4,100 h with 5,500,000c recorded resale. Headers, storage and contractors are in scope only where a combine action depends on them. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: High 1, Low 1, Medium 2.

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


