# Self-propelled sprayer (`sprayer_self_propelled`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-04-self-propelled-sprayer.md`
Evidence base: **source-only**. No runtime probe, no test suite, no live model provider.
Seed `sp-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon.

## Overall verdict

**Partially functional.**

The T3 sprayer loads once, is gated behind `equipment_training`, is acquirable at three prices with
a real 35-day new-unit lead, binds only to spray-capable work behind the `sprayer_applicator` +
`wps_handler` gates, is stopped by the drift gate before chemical is consumed, wears, burns 12 L/h
from 400 L, services, repairs, lays up with a real sprayer drain, auctions and scores. The gaps are
calibration/economic honesty: used NAV far below the used price, no annual cold-exposure cap, RTK
overlap only in the overdue branch, service inflating NAV beyond cost, and over-application not
drawing the extra chemical from inventory.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed run).

## Stage matrix

| # | Stage | Verdict | Primary findings |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | Fully functional | SP-01 |
| 2 | Work enabled and compatibility | Fully functional | SP-10 |
| 3 | Best/worst field conditions | Partially functional | SP-02, SP-03 |
| 4 | Settings and calibration | Partially functional | SP-05 |
| 5 | Operation, capacity, refuelling | Fully functional | SP-04 |
| 6 | Wear, service, breakdown | Fully functional | SP-08 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter lay-up and cold start | Partially functional | SP-03 |
| 9 | Enterprise interaction | Fully functional | SP-06 |
| 10 | Resale, auction, NAV | Fully functional | SP-01 |
| 11 | Failure modes and recovery | Fully functional | - |
| 12 | Profit, invariants, repeatability | Not established | SP-04, SP-05 |

Findings: **0 Critical, 0 High, 5 Medium, 4 Low** - [findings-and-fixes.md](findings-and-fixes.md).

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
