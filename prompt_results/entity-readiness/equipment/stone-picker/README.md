# Entity audit: Stone picker (`stone_picker`)

Overall verdict: **Partially functional**.

Technical support: the stone picker is a real T1 tractor-drawn `stone_pick`
implement with a single catalog identity, a zero-day lead, cash/lease/used
acquisition, a crop-ceiling gate, a real completion leg that removes one stone
class, and the shared wear/service/repair/lay-up/resale machinery. Gaps: the
six-night annual cold-exposure cap is absent, stone load is not consumed by
`potatoBlightQuality`, and a used picker's NAV is far below its purchase price.
Economic viability: **not established** (source-only audit; no fixed-seed run
was executed).

## Scope and method

- Entity: `stone_picker` ("Stone picker"), T1, tractor mount, 75 hp required,
  2.4 m, 3 ac/h, sole capability `stone_pick`, purchase 1,500,000¢, used
  787,500¢, lease 33,750¢/month, zero-day lead.
- Evidence classes used: **source-verified**, **committed-artifact**,
  **historical**. **runtime-probed**: none.
- Declared replay identity (recorded, not executed): seed
  `farmer-bench-audit-stone-picker`, ruleset `standard`, opening scenario
  `default`, horizon 365 days.
- Runtime behavior is **not re-probed**: no dispatcher probe, no test suite, no
  live provider.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease and used condition | stage-02-acquisition-cash-lease-used.md | Functional (USED-BASIS) |
| 3 | Work enabled and compatibility | stage-03-work-enabled-compatibility.md | Functional |
| 4 | Best and worst field conditions | stage-04-field-conditions.md | Functional |
| 5 | Settings and calibration | stage-05-settings-calibration.md | Functional (no fake calibration) |
| 6 | Operation, capacity, buffers and refuel | stage-06-operation-capacity-buffers-refuel.md | Functional |
| 7 | Wear, service and breakdown | stage-07-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 8 | Repair and parts | stage-08-repair-parts.md | Functional |
| 9 | Winter lay-up and cold start | stage-09-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 10 | Interaction with the crop enterprise | stage-10-crop-enterprise-interaction.md | Partial (STONE-01) |
| 11 | Resale, auction and NAV | stage-11-resale-auction-nav.md | Functional (USED-BASIS) |
| 12 | Failure modes and recovery | stage-12-failure-modes-recovery.md | Functional |
| 13 | Profit, invariants and repeatability | stage-13-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the stone-pick loop in source.
- Economic viability of owning or leasing the picker versus paying stone
  dockage is unproven without a fixed-seed 365-day run.
