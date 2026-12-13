# Entity audit: Roller (`roller`)

Overall verdict: **Partially functional**.
Technical support: the roller is a real T1 tractor-drawn `roll` implement. A
post-sowing, in-window, fit-soil pass firms the seedbed, breaks a crust and raises
yield potential 2.5%; a wet pass adds crust loss. It has no fake calibration, it
wears/services/repairs/lays up/resells like the rest of the fleet and it refuses
a second purchase. Gaps: the six-night annual cold-exposure cap is absent and the
cold-wear constant differs from the brief. Economic viability: **not
established** (source-only audit).

## Scope and method

- Entity: `roller`, 6.1 m, 75 hp requirement, sole operation `roll`, T1,
  zero-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **runtime-probed** (none), **historical**.
- Declared replay identity (not executed): seed `farmer-bench-audit-roller`,
  ruleset `standard`, opening scenario `default` (40-acre starting lease),
  horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease, used condition | stage-02-acquisition-cash-lease-used.md | Functional |
| 3 | Work enabled and compatibility | stage-03-work-enabled-compatibility.md | Functional |
| 4 | Best and worst field conditions | stage-04-field-conditions.md | Functional |
| 5 | Settings, calibration | stage-05-settings-calibration.md | Functional (no fake calibration) |
| 6 | Operation, capacity, buffers, refuel | stage-06-operation-capacity-buffers-refuel.md | Functional |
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

- None that stop the roll loop in source.
- Economic viability of owning vs hiring a roller is unproven without a
  fixed-seed run.
