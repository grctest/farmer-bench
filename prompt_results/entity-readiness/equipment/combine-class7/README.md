# Combine (used class 7) (`combine_class7`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-05-combine-class7.md`
Evidence base: **source-only**. No runtime probe, no test suite, no live model provider.
Seed `c7-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon.

## Overall verdict

**Partially functional.**

The combine loads once, is acquirable at three prices with a 14-day lead, binds matched headers
behind the crop-scope and mount gates, converts settings into bounded rotor/dock losses at
settlement, harvests into persisted grain inventory, unloads partial lots without duplication,
gates storage and wet-holding, wears, burns 32 L/h from 500 L, services, repairs, lays up,
auctions and scores. The main defect is a starting-instance NAV cliff (5.5M stamped vs ~0.825M
appraised), plus the shared used-basis, cold-exposure and service-valuation issues.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed run).

## Stage matrix

| # | Stage | Verdict | Primary findings |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | Partially functional | C7-01, C7-05 |
| 2 | Work enabled and compatibility | Fully functional | - |
| 3 | Best/worst field conditions | Partially functional | C7-02, C7-03 |
| 4 | Settings and calibration | Fully functional | - |
| 5 | Operation, capacity, refuelling | Fully functional | - |
| 6 | Wear, service, breakdown | Fully functional | C7-04 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter lay-up and cold start | Partially functional | C7-03 |
| 9 | Storage/handling enterprise | Fully functional | - |
| 10 | Resale, auction, NAV | Fully functional | C7-01, C7-05 |
| 11 | Failure modes and recovery | Fully functional | - |
| 12 | Profit, invariants, repeatability | Not established | - |

Findings: **0 Critical, 1 High, 3 Medium, 2 Low** - [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
2. [stage-02-compatibility.md](stage-02-compatibility.md)
3. [stage-03-field-conditions.md](stage-03-field-conditions.md)
4. [stage-04-calibration.md](stage-04-calibration.md)
5. [stage-05-operation-refuelling.md](stage-05-operation-refuelling.md)
6. [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
7. [stage-07-repair-parts.md](stage-07-repair-parts.md)
8. [stage-08-layup-cold-start.md](stage-08-layup-cold-start.md)
9. [stage-09-enterprise-interaction.md](stage-09-enterprise-interaction.md)
10. [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
11. [stage-11-failure-recovery.md](stage-11-failure-recovery.md)
12. [stage-12-profit-invariants.md](stage-12-profit-invariants.md)
