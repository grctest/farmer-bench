# Grain header (20 ft) (`grain_header_20ft`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-31-grain-header-20ft.md`
Evidence base: **source-only** (no runtime probe, no test suite, no live model provider).
Recorded context: seed `gh20-audit-2026`, ruleset `standard` (machinery passes are ruleset-agnostic where cited), standard opening scenario, 365-day horizon. No run executed.

## Overall verdict

**Partially functional.**

The catalog entry, three-way price basis, combine-only mount, six-crop scope, 6.1 m / 8 kph capacity, one-hour header switch, combine-loss settlement, header-specific breakage curve, repair downtime, storm/lay-up/cold exposure, 18% mismatch pricing, condition-driven sale/auction and NAV scoring are all wired end to end for `grain_header_20ft`. The material gaps are the catalog-only header binding (a header can be used without an owned, delivered fleet record), fixed setting windows, weather-day-derived rather than persisted stand loss input, and the opening-fleet NAV anchor exceeding the immediate sale quote.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed 365-day run was executed).

## Stage matrix

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | GH-04 (opening basis) |
| 2 | Capability and compatibility | Partially functional | **GH-03** |
| 3 | Best and worst conditions | Partially functional | GH-02 |
| 4 | Settings and calibration | Partially functional | GH-01 |
| 5 | Operation and capacity | Fully functional | - |
| 6 | Wear, service and breakdown | Fully functional | GH-06, GH-07 |
| 7 | Repair and parts | Fully functional | GH-05 |
| 8 | Winter, cold and storm exposure | Fully functional | - |
| 9 | Crops, livestock and storage interaction | Fully functional | GH-08 (prompt drift) |
| 10 | Resale, auction and NAV | Fully functional | GH-04 |
| 11 | Failure modes and recovery | Fully functional | - |
| 12 | Profit, invariants and repeatability | Not verifiable | - |

Findings: **0 Critical, 1 High, 3 Medium, 4 Low** - see [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md)
2. [stage-02-capability-compatibility.md](stage-02-capability-compatibility.md)
3. [stage-03-best-worst-conditions.md](stage-03-best-worst-conditions.md)
4. [stage-04-settings-calibration.md](stage-04-settings-calibration.md)
5. [stage-05-operation-capacity.md](stage-05-operation-capacity.md)
6. [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
7. [stage-07-repair-parts.md](stage-07-repair-parts.md)
8. [stage-08-winter-cold-storm-exposure.md](stage-08-winter-cold-storm-exposure.md)
9. [stage-09-crop-storage-interaction.md](stage-09-crop-storage-interaction.md)
10. [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
11. [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
12. [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

Verification and evidence basis: [verification.md](verification.md).
