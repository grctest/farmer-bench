# Entity audit: Mechanical weeder (`mechanical_weeder`)

Overall verdict: **Partially functional**.

Technical support: the weeder is a real T1 tractor-drawn `weed` implement with a
single catalog identity, immediate delivery, cash/lease/used acquisition, a
weed-tool ladder that distinguishes it from the row hoe, activation gates for
clean fields and oversized weeds, a completion leg that lowers the persisted
weed seedbank (and raises it when the pass is wrong), resistance stamping with a
shared-machine carrier, and the shared wear/service/repair/lay-up/resale
machinery. Gaps: cultivation does not relieve the herbicide-resistance record,
the six-night cold-exposure cap is absent and used NAV is far below the paid
price. Economic viability: **not established** (source-only audit).

## Scope and method

- Entity: `mechanical_weeder` ("Mechanical weeder"), T1, weeder, tractor mount,
  75 hp required, 6.1 m, capability `weed`, purchase 900,000¢, used 472,500¢,
  lease 20,250¢/month, zero-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **historical**. **runtime-probed**: none.
- Declared replay identity (recorded, not executed): seed
  `farmer-bench-audit-mechanical-weeder`, ruleset `standard`, opening scenario
  `default`, horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease and used | stage-02-acquisition-cash-lease-used.md | Functional (USED-BASIS) |
| 3 | Work enabled and compatibility | stage-03-work-enabled-compatibility.md | Functional |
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

- None that stop the weed loop in source.
- Economic viability of owning the weeder versus spraying is unproven without
  a fixed-seed 365-day run.
