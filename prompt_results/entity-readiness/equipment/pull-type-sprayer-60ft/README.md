# Entity audit: Pull-type sprayer (60 ft) (`sprayer_pull_60ft`)

Overall verdict: **Partially functional**.
Technical support: the sprayer is a real T1 tractor-drawn `spray` implement with a
live acquisition, calibration, label/PHI/REI gate, drift, spray-efficacy,
wear/repair/lay-up and resale loop. Two advertised mechanics are weaker than the
brief states: there is no sprayer chemical/water tank buffer or refill step, and
the starting-fleet unit begins calibration-overdue. Economic viability: **not
established** (source-only audit, no run executed).

## Scope and method

- Entity: `sprayer_pull_60ft`, 18.3 m boom, 7 ac/h, 75 hp requirement, `spray`.
- Evidence classes: **source-verified**, **committed-artifact**,
  **runtime-probed** (none), **historical**.
- Declared replay identity (not executed): seed
  `farmer-bench-audit-sprayer-60ft`, ruleset `standard`, opening scenario
  `default` (40-acre starting lease), horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and acquisition | stage-01-identity-catalog-acquisition.md | Functional |
| 2 | Work enabled and compatibility | stage-02-work-enabled-compatibility.md | Functional |
| 3 | Field and weather conditions | stage-03-field-conditions.md | Functional |
| 4 | Settings and calibration | stage-04-settings-calibration.md | Partial (NEW-CAL-DEBT) |
| 5 | Operation, capacity, buffers, refuel | stage-05-operation-capacity-buffers-refuel.md | Partial (WATER-BUFFER-MISSING) |
| 6 | Wear, service and breakdown | stage-06-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 7 | Repair and parts | stage-07-repair-parts.md | Functional |
| 8 | Winter lay-up and cold start | stage-08-winter-layup-cold-start.md | Partial |
| 9 | Interaction with the crop enterprise | stage-09-crop-enterprise-interaction.md | Functional |
| 10 | Resale, auction and NAV | stage-10-resale-auction-nav.md | Functional (USED-BASIS) |
| 11 | Failure modes and recovery | stage-11-failure-modes-recovery.md | Functional |
| 12 | Profit, invariants and repeatability | stage-12-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the core spray-to-crop loop in source.
- Economic viability and the exact per-seed outcome are unproven without a
  fixed-seed run.
