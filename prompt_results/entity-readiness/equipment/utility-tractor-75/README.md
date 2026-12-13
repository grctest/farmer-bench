# Utility tractor (75 hp) (`utility_tractor_75`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-01-utility-tractor-75.md`
Evidence base: **source-only**. No runtime probe, no test suite, no live model provider.
Seed `ut-audit-2026`, ruleset `realism_v1` (the sole ruleset), standard opening scenario, 365-day horizon.
Committed artifacts are dated evidence, not proof that today's source behaves identically.

## Overall verdict

**Partially functional.**

The machine is catalogued once, acquirable at three prices, bindable as a T1 power unit behind a
real power gate, worn by ground and weather, fuelled from its 70 L tank, serviced on a 100 h / 500 km
clock, breakable, repairable, lay-up-able, auctionable and scored in NAV. The gaps are in
calibration and economic honesty rather than a dead core path: the used NAV basis is far below the
used price, routine service can inflate NAV beyond its cost, the brief's cold-exposure cap is not
enforced, and the catalog 30 kph rating only governs switch travel.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed run).

## Stage matrix

| # | Stage | Verdict | Primary findings |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | Fully functional | UT-01 |
| 2 | Work enabled and compatibility | Fully functional | - |
| 3 | Best/worst field conditions | Partially functional | UT-02, UT-03 |
| 4 | Settings and calibration | Fully functional | UT-07 |
| 5 | Operation, capacity, refuelling | Fully functional | UT-04 |
| 6 | Wear, service, breakdown | Fully functional | UT-05 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter lay-up and cold start | Partially functional | UT-03 |
| 9 | Enterprise interaction | Fully functional | UT-06 |
| 10 | Resale, auction, NAV | Fully functional | UT-01 |
| 11 | Failure modes and recovery | Fully functional | - |
| 12 | Profit, invariants, repeatability | Not established | UT-04 |

Findings: **0 Critical, 0 High, 4 Medium, 3 Low** - [findings-and-fixes.md](findings-and-fixes.md).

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
