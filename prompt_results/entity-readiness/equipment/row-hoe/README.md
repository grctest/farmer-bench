# Entity audit: Row hoe (`row_hoe`)

Overall verdict: **Partially functional**.

Technical support: the row hoe is a real T1 tractor-drawn `weed` implement with a
single catalog identity, immediate delivery, cash/lease/used acquisition, a
distinct cheaper identity from the mechanical weeder, hoe-specific activation
refusals (non-row crop, narrow rows, closed canopy), a completion leg that
reduces the persisted weed seedbank and books skill/timing-dependent crop
injury, resistance stamping, and the shared wear/service/repair/lay-up/resale
machinery. Gaps: the row-spacing gate is a generic < 0.3 m threshold rather than
alignment to the hoe's rows, cultivation does not relieve herbicide resistance,
the six-night cold-exposure cap is absent and used NAV is far below the price.
Economic viability: **not established** (source-only audit).

## Scope and method

- Entity: `row_hoe` ("Row hoe"), T1, weeder, tractor mount, 75 hp required,
  6.1 m, capability `weed`, purchase 400,000¢, used 210,000¢, lease
  9,000¢/month, zero-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **historical**. **runtime-probed**: none.
- Declared replay identity (recorded, not executed): seed
  `farmer-bench-audit-row-hoe`, ruleset `standard`, opening scenario `default`,
  horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease and used | stage-02-acquisition-cash-lease-used.md | Functional (USED-BASIS) |
| 3 | Work enabled and compatibility | stage-03-work-enabled-compatibility.md | Functional (HOE-01 partial) |
| 4 | Best and worst field conditions | stage-04-field-conditions.md | Functional |
| 5 | Settings and calibration | stage-05-settings-calibration.md | Functional (no fake calibration) |
| 6 | Operation, capacity, buffers and refuel | stage-06-operation-capacity-buffers-refuel.md | Functional |
| 7 | Wear, service and breakdown | stage-07-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 8 | Repair and parts | stage-08-repair-parts.md | Functional |
| 9 | Winter lay-up and cold start | stage-09-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 10 | Interaction with the crop enterprise | stage-10-crop-enterprise-interaction.md | Partial (WEED-01) |
| 11 | Resale, auction and NAV | stage-11-resale-auction-nav.md | Functional (USED-BASIS) |
| 12 | Failure modes and recovery | stage-12-failure-modes-recovery.md | Functional |
| 13 | Profit, invariants and repeatability | stage-13-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the inter-row loop in source.
- Economic viability of the hoe versus the weeder or herbicide is unproven
  without a fixed-seed 365-day run.
