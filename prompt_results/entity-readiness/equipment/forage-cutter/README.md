# Entity audit: Forage cutter/mower (`forage_cutter`)

Overall verdict: **Partially functional**.

Technical support: the cutter is a real T1 tractor-drawn mower with a single
catalog identity, a seven-day lead, cash/lease/used acquisition, a four-operation
capability set with an exact `[alfalfa, cover_mix]` crop scope enforced at
activation, a forage windrow lifecycle with curing, rain haircuts, early-cut
premium at baling, cover termination, storage-capacity gating at baling, and the
shared wear/service/repair/lay-up/resale machinery. Gaps: storage is checked only
when baling, not when mowing; the six-night cold-exposure cap is absent and used
NAV is far below the price. Economic viability: **not established** (source-only
audit).

## Scope and method

- Entity: `forage_cutter` ("Forage cutter/mower"), T1, mower, tractor mount,
  75 hp required, 4.6 m, 5.5 ac/h, capabilities
  `harvest/terminate_cover/mow_forage/rake_forage`, crop scope
  `[alfalfa, cover_mix]`, purchase 1,200,000¢, used 630,000¢, lease
  27,000¢/month, seven-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **historical**. **runtime-probed**: none.
- Declared replay identity (recorded, not executed): seed
  `farmer-bench-audit-forage-cutter`, ruleset `standard`, opening scenario
  `default`, horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease, lead and used | stage-02-acquisition-cash-lease-lead-used.md | Functional (USED-BASIS) |
| 3 | Work enabled, crop scope and compatibility | stage-03-work-enabled-crop-scope-compatibility.md | Functional |
| 4 | Best and worst field conditions | stage-04-field-conditions.md | Functional |
| 5 | Settings and calibration | stage-05-settings-calibration.md | Functional |
| 6 | Operation, capacity, buffers and refuel | stage-06-operation-capacity-buffers-refuel.md | Partial (FORAGE-01) |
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

- None that stop the mow/rake/bale loop in source.
- Economic viability of the cutter versus custom baling is unproven without a
  fixed-seed 365-day run.
