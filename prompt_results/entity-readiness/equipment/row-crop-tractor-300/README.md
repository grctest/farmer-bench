# Row-crop tractor (300 hp) (`row_crop_tractor_300`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-03-row-crop-tractor-300.md`
Evidence base: **source-only**. No runtime probe, no test suite, no live model provider.
Seed `rt300-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon.

## Overall verdict

**Partially functional.**

The T3 tractor loads once, is genuinely absent from the starting fleet, is gated behind the
`equipment_training` qualification, is acquirable at three prices with a real 21-day new-unit lead
(refused if it cannot clear the year), binds as a 300-hp power unit behind the power gate, and
carries wear, fuel, service, repair, lay-up, auction and NAV. The gaps are calibration/economic
honesty: used NAV far below the used price, service inflating NAV beyond cost, no annual
cold-exposure cap, speed scope, and no advisory for a much smaller implement.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed run).

## Stage matrix

| # | Stage | Verdict | Primary findings |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | Fully functional | RT3-01 |
| 2 | Work enabled and compatibility | Fully functional | RT3-08 |
| 3 | Best/worst field conditions | Partially functional | RT3-02, RT3-03 |
| 4 | Settings and calibration | Fully functional | RT3-07 |
| 5 | Operation, capacity, refuelling | Fully functional | RT3-04 |
| 6 | Wear, service, breakdown | Fully functional | RT3-05 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter lay-up and cold start | Partially functional | RT3-03 |
| 9 | Enterprise interaction | Fully functional | RT3-06 |
| 10 | Resale, auction, NAV | Fully functional | RT3-01 |
| 11 | Failure modes and recovery | Fully functional | - |
| 12 | Profit, invariants, repeatability | Not established | RT3-04 |

Findings: **0 Critical, 0 High, 4 Medium, 4 Low** - [findings-and-fixes.md](findings-and-fixes.md).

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
