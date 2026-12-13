# Entity audit: Baler + hay equipment (`baler_hay_equipment`)

Overall verdict: **Partially functional**.
Technical support: the baler package is a real T1 tractor-drawn implement with
two distinct bale operations, a state-derived windrow moisture/curing model, a
capacity-gated storage intake, wet-bale spontaneous-combustion Night loss, a
live baler-calibration quality debit and a contractor alternative. Gaps: bale
density/size settings are not persisted, a wet windrow still burns fuel before
the completion refusal, and one older calibration write is dead. Economic
viability: **not established** (source-only audit).

## Scope and method

- Entity: `baler_hay_equipment`, 1.5 m, 75 hp requirement, `bale_straw` +
  `bale_forage`, T1, 7-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **runtime-probed** (none), **historical**.
- Declared replay identity (not executed): seed
  `farmer-bench-audit-baler-hay-equipment`, ruleset `standard`, opening scenario
  `default` (40-acre starting lease), horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and acquisition | stage-01-identity-catalog-acquisition.md | Functional |
| 2 | Work enabled and compatibility | stage-02-work-enabled-compatibility.md | Functional |
| 3 | Best and worst field conditions | stage-03-field-conditions.md | Functional |
| 4 | Settings, moisture and calibration | stage-04-settings-moisture-calibration.md | Partial (BALE-SETTINGS-ABSENT, BALER-CAL-DUPLICATE) |
| 5 | Operation, capacity, buffers, refuel | stage-05-operation-capacity-buffers-refuel.md | Partial (WET-WINDROW-FUEL) |
| 6 | Wear, service and breakdown | stage-06-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 7 | Repair and parts | stage-07-repair-parts.md | Functional |
| 8 | Winter lay-up and cold start | stage-08-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 9 | Interaction with the forage enterprise | stage-09-forage-enterprise-interaction.md | Functional |
| 10 | Resale, auction and NAV | stage-10-resale-auction-nav.md | Functional (USED-BASIS) |
| 11 | Failure modes and recovery | stage-11-failure-modes-recovery.md | Functional |
| 12 | Profit, invariants and repeatability | stage-12-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the bale-to-feed loop in source.
- Economic viability (bale value vs. fuel, wear, spoilage/combustion and the
  contractor alternative) is unproven without a fixed-seed run.
