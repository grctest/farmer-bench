# Entity audit: Field cultivator (15 ft) (`field_cultivator_15ft`)

Overall verdict: **Partially functional**.
Technical support: the cultivator is a real T1 tractor-drawn `till` implement
whose depth/passes prepare a seedbed, cut the weed seedbank, relieve compaction
and clear a failed stand. The main gaps are catalog-observation and cold-exposure
bounds, plus a "weed flush" benefit that source models only as a seedbank
reduction. Economic viability: **not established** (source-only audit).

## Scope and method

- Entity: `field_cultivator_15ft`, 4.6 m, 150 hp requirement, `till`, T1.
- Evidence classes: **source-verified**, **committed-artifact**,
  **runtime-probed** (none), **historical**.
- Declared replay identity (not executed): seed
  `farmer-bench-audit-field-cultivator-15ft`, ruleset `standard`, opening
  scenario `default` (40-acre starting lease), horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and acquisition | stage-01-identity-catalog-acquisition.md | Functional (COMMON-01) |
| 2 | Work enabled and compatibility | stage-02-work-enabled-compatibility.md | Functional |
| 3 | Best and worst field conditions | stage-03-field-conditions.md | Functional |
| 4 | Settings, depth and calibration | stage-04-settings-depth-calibration.md | Functional |
| 5 | Operation, capacity, buffers, refuel | stage-05-operation-capacity-buffers-refuel.md | Functional (TRAFFIC-REFUSAL-VS-QUEUE) |
| 6 | Wear, service and breakdown | stage-06-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 7 | Repair and parts | stage-07-repair-parts.md | Functional |
| 8 | Winter lay-up and cold start | stage-08-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 9 | Interaction with the crop enterprise | stage-09-crop-enterprise-interaction.md | Functional (WEED-FLUSH-NUANCE) |
| 10 | Resale, auction and NAV | stage-10-resale-auction-nav.md | Functional (USED-BASIS) |
| 11 | Failure modes and recovery | stage-11-failure-modes-recovery.md | Functional |
| 12 | Profit, invariants and repeatability | stage-12-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the cultivate loop in source.
- Economic viability (seedbed/weed benefit vs. fuel, wear and compaction) is
  unproven without a fixed-seed run.
