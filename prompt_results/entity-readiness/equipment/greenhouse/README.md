# Greenhouse - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-38-greenhouse.md`
Entity: the `greenhouse` protected-cultivation seam (`field.greenhouseClimate`) plus separate protected-cultivation structures.
Evidence base: **source-only** (no runtime probe, no test suite, no live model provider).
Recorded context: seed `gh-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. No run executed.

## Overall verdict

**Partially functional.**

The field seam, `manage_greenhouse` actions (enable/disable/climate/scout/beneficials/service/status), nightly advancement and energy charge, seeded controller faults with a priced service, humidity-driven disease pressure at settlement, crop-validated beneficial releases with persisted records, protected-structure build/energy/storm/flood/repair/sale and transplant integration are implemented with live callers. Gaps: the published status disease factor omits the cold-night/degree-hour term settlement applies; the greenhouse consumes no water and has no irrigation, lighting or CO2 control; a heater fault never freezes the crop; `disable` leaves the structure asset in NAV; and protected-structure NAV anchors exceed the condition-scaled realisation.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed 365-day run).

## Stage matrix

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | - |
| 2 | Capability and compatibility | Fully functional | - |
| 3 | Best and worst conditions | Partially functional | G2-02 |
| 4 | Settings and calibration | Fully functional | G2-02 |
| 5 | Operation and capacity | Partially functional | G2-03, G2-07 |
| 6 | Wear, service and breakdown | Partially functional | G2-06 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter, cold and storm exposure | Partially functional | G2-06 |
| 9 | Crops, livestock and storage interaction | Fully functional | - |
| 10 | Resale, auction and NAV | Partially functional | G2-04, G2-05 |
| 11 | Failure modes and recovery | Fully functional | - |
| 12 | Profit, invariants and repeatability | Not verifiable | - |

Findings: **0 Critical, 0 High, 5 Medium, 1 Low** - see [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
2. [stage-02-capability-compatibility.md](stage-02-capability-compatibility.md)
3. [stage-03-best-worst-conditions.md](stage-03-best-worst-conditions.md)
4. [stage-04-settings-calibration.md](stage-04-settings-calibration.md)
5. [stage-05-operation-capacity.md](stage-05-operation-capacity.md)
6. [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
7. [stage-07-repair-parts.md](stage-07-repair-parts.md)
8. [stage-08-winter-cold-storm.md](stage-08-winter-cold-storm.md)
9. [stage-09-crops-livestock-storage.md](stage-09-crops-livestock-storage.md)
10. [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
11. [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
12. [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

Verification and evidence basis: [verification.md](verification.md).
