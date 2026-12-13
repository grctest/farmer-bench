# Entity audit: Potato planter (4-row) (`potato_planter_4row`)

Overall verdict: **Partially functional**.

Technical support: the planter is a real T2 tractor-drawn `plant` machine with a
single catalog identity, a 28-day lead, cash/lease/used acquisition, a T2
certification gate, an exact `[potato]` crop scope enforced at activation, a
365-day planter calibration whose overdue error folds into the persisted stand,
a seed-inventory buffer settled at dispatch, and the shared
wear/service/repair/lay-up/resale machinery. Gaps: the order's published rate is
the catalog ac/h before condition scaling, the six-night cold-exposure cap is
absent and used NAV is far below the price. Economic viability: **not
established** (source-only audit).

## Scope and method

- Entity: `potato_planter_4row` ("Potato planter (4-row)"), T2, planter, tractor
  mount, 150 hp required, 3 m, 3 ac/h, capability `plant`, crop scope
  `[potato]`, purchase 2,600,000¢, used 1,365,000¢, lease 58,500¢/month,
  28-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **historical**. **runtime-probed**: none.
- Declared replay identity (recorded, not executed): seed
  `farmer-bench-audit-potato-planter`, ruleset `standard`, opening scenario
  `default`, horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease, lead and used | stage-02-acquisition-cash-lease-lead-used.md | Functional (USED-BASIS) |
| 3 | Work enabled, crop scope and compatibility | stage-03-work-enabled-crop-scope-compatibility.md | Functional (PLANTER-01) |
| 4 | Best and worst field conditions | stage-04-field-conditions.md | Functional |
| 5 | Settings and calibration | stage-05-settings-calibration.md | Functional |
| 6 | Operation, capacity, buffers and refuel | stage-06-operation-capacity-buffers-refuel.md | Functional |
| 7 | Wear, service and breakdown | stage-07-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 8 | Repair and parts | stage-08-repair-parts.md | Functional |
| 9 | Winter lay-up and cold start | stage-09-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 10 | Interaction with the crop enterprise | stage-10-crop-enterprise-interaction.md | Functional |
| 11 | Resale, auction and NAV | stage-11-resale-auction-nav.md | Functional (USED-BASIS) |
| 12 | Failure modes and recovery | stage-12-failure-modes-recovery.md | Functional |
| 13 | Profit, invariants and repeatability | stage-13-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the planting loop in source.
- Economic viability of the 4-row potato planter is unproven without a
  fixed-seed 365-day run.
