# Entity audit: Chisel plow (12 ft) (`chisel_plow_12ft`)

Overall verdict: **Partially functional**.
Technical support: the plow is a real T1 tractor-drawn `till` implement whose
depth/passes change residue, compaction, weed seedbank and seedbed state, and it
clears a failed stand. It acquires immediately (zero lead), wears, services,
repairs, lays up and resells. Two catalog-observation issues remain: a second buy
of a starting-fleet unit is not refused, and the cold-exposure annual cap is
absent. Economic viability: **not established** (source-only audit).

## Scope and method

- Entity: `chisel_plow_12ft`, 3.7 m, 150 hp requirement, `till`, T1.
- Evidence classes: **source-verified**, **committed-artifact**,
  **runtime-probed** (none), **historical**.
- Declared replay identity (not executed): seed
  `farmer-bench-audit-chisel-plow-12ft`, ruleset `standard`, opening scenario
  `default` (40-acre starting lease), horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and acquisition | stage-01-identity-catalog-acquisition.md | Functional (COMMON-01) |
| 2 | Work enabled and compatibility | stage-02-work-enabled-compatibility.md | Functional |
| 3 | Best and worst field conditions | stage-03-field-conditions.md | Functional |
| 4 | Settings, depth and calibration | stage-04-settings-depth-calibration.md | Functional |
| 5 | Operation, capacity, buffers, refuel | stage-05-operation-capacity-buffers-refuel.md | Functional |
| 6 | Wear, service and breakdown | stage-06-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 7 | Repair and parts | stage-07-repair-parts.md | Functional |
| 8 | Winter lay-up and cold start | stage-08-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 9 | Interaction with the crop enterprise | stage-09-crop-enterprise-interaction.md | Functional |
| 10 | Resale, auction and NAV | stage-10-resale-auction-nav.md | Functional |
| 11 | Failure modes and recovery | stage-11-failure-modes-recovery.md | Functional |
| 12 | Profit, invariants and repeatability | stage-12-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the till loop in source.
- Economic viability (tillage benefit vs. fuel, wear and compaction cost) is
  unproven without a fixed-seed run.
