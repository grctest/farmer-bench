# The flower cutter (flower_cutter) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The catalog entry, exact `[cut_flowers, sunflower_flowers]` scope, crew/per-cut labour posting, wear, repair, lay-up, resale and recovery are source-wired; the advertised `cut_flowers` work-order operation has no crop-scope gate or settlement and cooler capacity is advisory. |
| Economic viability | Not established: a used cutter mints NAV about 59% below its 450,000c price, per-cut wages versus grade-protected bunch revenue were not measured, and no fixed-seed season ran. |

One machine entity: `flower_cutter`, T1 tractor-drawn mower, capabilities `harvest` and `cut_flowers`, crop scope `[cut_flowers, sunflower_flowers]`, 55 hp required, 2.4 m, 2.5 ac/h, 7-day lead. The cutting crew, cooler and florist buyer are in scope only as cutting depends on them. The prompt's 14 stages map onto this pack's 12-stage skeleton with acquisition folded into stage 1 and failure/profit split at the end. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: High 1, Medium 3.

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


