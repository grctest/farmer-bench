# Row-crop tractor (150 hp) (`row_crop_tractor_150`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-02-row-crop-tractor-150.md`
Evidence base: **source-only**. No runtime probe, no test suite, no live model provider.
Seed `rt150-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon.

## Overall verdict

**Partially functional.**

The T2 tractor is catalogued once, gated behind a real `equipment_training` qualification, acquirable
at three prices with a 7-day new-unit lead, bindable as a 150-hp power unit behind a real power
gate, worn, fuelled from 250 L, serviced, repaired, laid up, auctioned and scored. The gaps are
calibration/economic honesty: used NAV basis far below the used price, routine service inflating
NAV beyond cost, no annual cold-exposure cap, and the catalog speed governing only switch travel.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed run).

## Stage matrix

| # | Stage | Verdict | Primary findings |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | Fully functional | RT1-01 |
| 2 | Work enabled and compatibility | Fully functional | - |
| 3 | Best/worst field conditions | Partially functional | RT1-02, RT1-03 |
| 4 | Settings and calibration | Fully functional | RT1-07 |
| 5 | Operation, capacity, refuelling | Fully functional | RT1-04 |
| 6 | Wear, service, breakdown | Fully functional | RT1-05 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter lay-up and cold start | Partially functional | RT1-03 |
| 9 | Enterprise interaction | Fully functional | RT1-06 |
| 10 | Resale, auction, NAV | Fully functional | RT1-01 |
| 11 | Failure modes and recovery | Fully functional | - |
| 12 | Profit, invariants, repeatability | Not established | RT1-04 |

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
