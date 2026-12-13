# Entity audit: Subsoiler (`subsoiler`)

Overall verdict: **Partially functional**.
Technical support: the subsoiler is a real T1 tractor-drawn deep-tillage implement.
A validated deep pass reduces persisted deep compaction, raises rooting depth,
adds draft fuel and reaches harvest settlement through the soil-grading factor.
Gaps: cold-exposure annual cap, cold-wear value drift, and the brief's
water/nutrient-uptake claim is not the actual mechanism. Economic viability:
**not established** (source-only audit).

## Scope and method

- Entity: `subsoiler`, 3 m, 5 kph working speed, 150 hp requirement, `till`, T1,
  7-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **runtime-probed** (none), **historical**.
- Declared replay identity (not executed): seed
  `farmer-bench-audit-subsoiler`, ruleset `standard`, opening scenario
  `default` (40-acre starting lease), horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and acquisition | stage-01-identity-catalog-acquisition.md | Functional |
| 2 | Work enabled and compatibility | stage-02-work-enabled-compatibility.md | Functional |
| 3 | Best and worst field conditions | stage-03-field-conditions.md | Functional |
| 4 | Settings, depth and calibration | stage-04-settings-depth-calibration.md | Functional |
| 5 | Operation, capacity, buffers, refuel | stage-05-operation-capacity-buffers-refuel.md | Functional (TRAFFIC-REFUSAL-VS-QUEUE) |
| 6 | Wear, service and breakdown | stage-06-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 7 | Repair and parts | stage-07-repair-parts.md | Functional |
| 8 | Winter lay-up and cold start | stage-08-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 9 | Interaction with the crop enterprise | stage-09-crop-enterprise-interaction.md | Functional (UPTAKE-CLAIM-NUANCE) |
| 10 | Resale, auction and NAV | stage-10-resale-auction-nav.md | Functional (USED-BASIS) |
| 11 | Failure modes and recovery | stage-11-failure-modes-recovery.md | Functional |
| 12 | Profit, invariants and repeatability | stage-12-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the deep-till loop in source.
- Economic viability (draft fuel and wear vs. compaction relief) is unproven
  without a fixed-seed run.
