# Entity audit: Potato harvester (2-row trailed) (`potato_harvester_2row`)

Overall verdict: **Partially functional**.

Technical support: the harvester is a real T2 tractor-drawn specialist `harvest`
machine with a single catalog identity, a 35-day lead, cash/lease/used
acquisition, a T2 certification gate, an exact `[potato]` crop scope enforced at
activation, a potato lift that books bruise/stone-strike grade ceilings, cure
storability and dockage into the lot, root-store capacity tools, and the shared
wear/service/repair/lay-up/resale machinery. Gaps: there is no potato-lift
contractor service to compare against ownership; the full-store preflight is
bushel-only and skips potato; the stone haircut in the cure forecast is not applied
at settlement; the six-night cold-exposure cap is absent and used NAV is far
below the price. Economic viability: **not established** (source-only audit).

## Scope and method

- Entity: `potato_harvester_2row` ("Potato harvester (2-row trailed)"), T2,
  specialist, tractor mount, 150 hp required, 1.8 m, 2 ac/h, capability
  `harvest`, crop scope `[potato]`, purchase 6,800,000¢, used 3,570,000¢, lease
  153,000¢/month, 35-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **historical**. **runtime-probed**: none.
- Declared replay identity (recorded, not executed): seed
  `farmer-bench-audit-potato-harvester`, ruleset `standard`, opening scenario
  `default`, horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease, lead, custom hire and used | stage-02-acquisition-cash-lease-lead-custom-hire-used.md | Partial (HARV-01, USED-BASIS) |
| 3 | Work enabled, crop scope and compatibility | stage-03-work-enabled-crop-scope-compatibility.md | Functional |
| 4 | Best and worst field conditions | stage-04-field-conditions.md | Functional |
| 5 | Settings and calibration | stage-05-settings-calibration.md | Functional |
| 6 | Operation, capacity, buffers and refuel | stage-06-operation-capacity-buffers-refuel.md | Partial (HARV-02) |
| 7 | Wear, service and breakdown | stage-07-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 8 | Repair and parts | stage-08-repair-parts.md | Functional |
| 9 | Winter lay-up and cold start | stage-09-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 10 | Interaction with the crop enterprise | stage-10-crop-enterprise-interaction.md | Partial (HARV-03) |
| 11 | Resale, auction and NAV | stage-11-resale-auction-nav.md | Functional (USED-BASIS) |
| 12 | Failure modes and recovery | stage-12-failure-modes-recovery.md | Functional |
| 13 | Profit, invariants and repeatability | stage-13-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the lift loop in source.
- Without a potato-lift contractor quote, the buy-vs-hire decision cannot be
  exercised as the brief describes.
- Economic viability is unproven without a fixed-seed 365-day run.
