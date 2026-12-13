# Entity audit: Lime-capable spreader (`lime_capable_spreader`)

Overall verdict: **Partially functional**.

Technical support: the spreader is a real T1 tractor-drawn `fertilize` implement
with one catalog identity, a seven-day lead, cash/lease/used acquisition, a real
`lime_spreader_kit` factory option, a priced lime work-order variant that moves
persisted soil pH through consumed lime inventory, and the shared
wear/service/repair/lay-up/resale machinery. Gaps: the lime order is planned at
the legacy 6 m width rather than the spreader's published 12.2 m, the 400 kg
hopper is metadata rather than a per-pass cap, lime inventory is not reserved
between orders, the six-night cold-exposure cap is absent and used NAV is far
below the paid price. Economic viability: **not established** (source-only
audit).

## Scope and method

- Entity: `lime_capable_spreader` ("Lime-capable spreader"), T1, spreader,
  tractor mount, 75 hp required, 12.2 m, capability `fertilize`, purchase
  2,400,000¢, used 1,260,000¢, lease 54,000¢/month, lead 7 days.
- Evidence classes: **source-verified**, **committed-artifact**,
  **historical**. **runtime-probed**: none.
- Declared replay identity (recorded, not executed): seed
  `farmer-bench-audit-lime-spreader`, ruleset `standard`, opening scenario
  `default`, horizon 365 days.
- Runtime behavior is **not re-probed**: no probe, no test suite, no live
  provider.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease, lead and used | stage-02-acquisition-cash-lease-lead-used.md | Functional (USED-BASIS) |
| 3 | Factory option and compatibility | stage-03-factory-option-compatibility.md | Functional |
| 4 | Best and worst field conditions | stage-04-field-conditions.md | Functional |
| 5 | Settings and calibration | stage-05-settings-calibration.md | Functional (no fake calibration) |
| 6 | Operation, capacity, buffers and refuel | stage-06-operation-capacity-buffers-refuel.md | Partial (LIME-WIDTH-CAPACITY) |
| 7 | Wear, service and breakdown | stage-07-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 8 | Repair and parts | stage-08-repair-parts.md | Functional |
| 9 | Winter lay-up and cold start | stage-09-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 10 | Interaction with the crop enterprise | stage-10-crop-enterprise-interaction.md | Partial (LIME-HOPPER-CAP, LIME-INVENTORY-OVERSOLD) |
| 11 | Resale, auction and NAV | stage-11-resale-auction-nav.md | Functional (USED-BASIS) |
| 12 | Failure modes and recovery | stage-12-failure-modes-recovery.md | Functional |
| 13 | Profit, invariants and repeatability | stage-13-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the lime loop in source.
- The 12.2 m capacity gap makes every lime pass roughly twice as expensive in
  machine hours as its published width implies.
- Economic viability of owning or leasing the spreader is unproven without a
  fixed-seed 365-day run.
