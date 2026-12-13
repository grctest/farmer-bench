# Barn / machine shed - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-36-barn-and-machine-shed.md`
Entity: `barn` (2,000 sq_ft, condition 70, 2,500,000c resale) and `machine_shed` (3,000 sq_ft, condition 70, 2,000,000c resale).
Evidence base: **source-only** (no runtime probe, no test suite, no live model provider).
Recorded context: seed `bs-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. No run executed.

## Overall verdict

**Partially functional.**

Both structures resolve as distinct persisted assets; storm damage is capped at 40% and flood exposure at 15% with a reachable protection tool; the barn's failed-capacity 20-head loss is consumed by the housing gate; lay-up consumes shed space and shelters machines from storm and cold; repair clears storm damage only at full condition; sale is condition-driven and clears herd/shed references. Gaps: a failed barn does not disturb an already-housed herd, the two failed-barn seams are combined with `Math.max` (undercount when both fail), the storm/cold shelter still spares a laid-up stamp with no shed reference, and opening NAV anchors exceed the cash realisation.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed 365-day run).

## Stage matrix

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | - |
| 2 | Capability and compatibility | Fully functional | BS-03 |
| 3 | Best and worst conditions | Fully functional | - |
| 4 | Settings and calibration | Fully functional | - |
| 5 | Operation and capacity | Fully functional | - |
| 6 | Wear, service and breakdown | Partially functional | BS-01 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter, cold and storm exposure | Partially functional | BS-01 |
| 9 | Housing, machinery and storage interaction | Partially functional | BS-03 |
| 10 | Resale, auction and NAV | Fully functional | BS-02 |
| 11 | Failure modes and recovery | Partially functional | BS-03, BS-04 |
| 12 | Profit, invariants and repeatability | Not verifiable | - |

Findings: **0 Critical, 0 High, 4 Medium, 1 Low** - see [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
2. [stage-02-capability-compatibility.md](stage-02-capability-compatibility.md)
3. [stage-03-best-worst-conditions.md](stage-03-best-worst-conditions.md)
4. [stage-04-settings-calibration.md](stage-04-settings-calibration.md)
5. [stage-05-operation-capacity.md](stage-05-operation-capacity.md)
6. [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
7. [stage-07-repair-parts.md](stage-07-repair-parts.md)
8. [stage-08-winter-storm-exposure.md](stage-08-winter-storm-exposure.md)
9. [stage-09-housing-machinery-interaction.md](stage-09-housing-machinery-interaction.md)
10. [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
11. [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
12. [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

Verification and evidence basis: [verification.md](verification.md).
