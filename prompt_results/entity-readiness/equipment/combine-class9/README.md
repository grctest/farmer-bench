# Combine (class 9) (`combine_class9`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-06-combine-class9.md`
Evidence base: **source-only**. No runtime probe, no test suite, no live model provider.
Seed `c9-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon.

## Overall verdict

**Partially functional.**

The T2 combine loads once, is genuinely absent from the starting fleet, is gated behind
`equipment_training`, is acquirable at three prices with a real 35-day new-unit lead (refused if it
cannot clear the year), binds matched headers, turns settings into bounded rotor/dock losses,
harvests into persisted grain inventory, unloads 420 bu loads without duplication, gates storage and
wet-holding, wears, burns 45 L/h from 700 L, services, repairs, lays up, auctions and scores. The
gaps are the shared used-basis, cold-exposure and service-valuation issues plus the cold-wear
documentation drift.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed run).

## Stage matrix

| # | Stage | Verdict | Primary findings |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | Fully functional | C9-01 |
| 2 | Work enabled and compatibility | Fully functional | - |
| 3 | Best/worst field conditions | Partially functional | C9-02, C9-03 |
| 4 | Settings and calibration | Fully functional | - |
| 5 | Operation, capacity, refuelling | Fully functional | - |
| 6 | Wear, service, breakdown | Fully functional | C9-04 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter lay-up and cold start | Partially functional | C9-03 |
| 9 | Storage/handling enterprise | Fully functional | - |
| 10 | Resale, auction, NAV | Fully functional | C9-01 |
| 11 | Failure modes and recovery | Fully functional | - |
| 12 | Profit, invariants, repeatability | Not established | - |

Findings: **0 Critical, 0 High, 3 Medium, 2 Low** - [findings-and-fixes.md](findings-and-fixes.md).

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
