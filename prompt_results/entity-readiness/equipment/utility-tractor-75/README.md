# The utility tractor (75 hp) (`utility_tractor_75`) - entity readiness audit

**Overall verdict: Partially functional.**

| Result | Summary |
|---|---|
| Technical support | **Partially functional.** One catalog row and one tool registration per action; activation, wear, fuel, service, repair, lay-up and auction paths are wired into the engine and Night passes. Open defects: dead `transport_machine` operation, double fuel-expense leg, auction/NAV basis split, configure schema gap, unregistered configure codes, switch/odometer calibration drift. |
| Economic result | **Not established; negative on source arithmetic.** No fixed-seed run was executed. Used purchase mints NAV 609,000c against a 1,470,000c price; lease is 756,000c/year; auctioning the opening unit books about 838,600c net against a 337,500c NAV. |

One machine entity: `utility_tractor_75`, tier T1, 75 hp, 30 kph catalog road rating, 7 L/h, 70 L tank, capability `transport_machine`; it is already in the opening fleet at condition 65 / 3,200 h. Implements, crops and contractors are in scope only where a tractor action depends on them.

Fixed configuration reasoned about: seed `ut75-audit-2026`, ruleset `realism_v1`, canonical `standard` opening, horizon 365 days / 1,460 ticks (year-2 persistence reasoned separately).

No runtime probe was authorised or performed: this is a source-first audit and never claims that a dispatcher path succeeds. Evidence classes are **source-verified**, **committed-artifact** and **historical** only.

**Finding counts: Critical 0 - High 4 - Medium 7 - Low 5** (16 open; 2 prior claims resolved in current source).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility (power, mount, crop scope, headers/options)](02-work-enabled-compatibility.md) | Partially functional |
| 3 | [Best and worst field conditions (trafficability, mud, frost, wear, fuel)](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration: best and worst](04-settings-calibration.md) | Partially functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Partially functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Partially functional |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Partially functional |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable (no probe) |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, fixed configuration, sources inspected and limits.

## Three most important findings

1. **UT-H1** - The auction hammer for the opening tractor is about 838,600c net while its NAV and direct-sale quote are 337,500c/312,375c, so auctioning can raise NAV by about 501,100c with no production.
2. **UT-H2** - The same litre of diesel is expensed twice on tank machines: once when the yard lot is drawn into the tank (`fuel_expense`/`inventory`) and again when it burns (`fuel`/`inventory`).
3. **UT-H3** - A used unit costs 1,470,000c but mints at 609,000c NAV, an immediate 861,000c write-down that makes the used option worse than both leasing (756,000c) and buying new (NAV-neutral at purchase).
