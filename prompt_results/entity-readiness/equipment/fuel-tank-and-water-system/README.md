# Fuel tank / well water system - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-37-fuel-tank-and-water-system.md`
Entity: `fuel_tank` (2,000 L, condition 80, 300,000c resale) and `water_system` (1 farmstead, condition 70, 500,000c resale) fixed utilities.
Evidence base: **source-only** (no runtime probe, no test suite, no live model provider).
Recorded context: seed `fs-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. No run executed.

## Overall verdict

**Partially functional.**

Diesel pricing, delivery fees, bulk tiers, the elevator pump premium, next-morning delivery with a prepaid ledger post, the 5 L machine reserve, fuel burn against reserve, water freeze fraction, heated troughs, stock-water refusal, storm/flood damage, repair and condition-driven sale are all wired. The material gap is that yard fuel capacity and tank condition are code constants rather than the persisted `fuel_tank` structure: after the tank is sold, a delivery can still mint a diesel lot referencing the missing structure, and a zero-condition tank still supplies fuel. The water system's failure threshold also disagrees with the shared structure failure threshold, and there is no rebuild path for either utility.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed 365-day run).

## Stage matrix

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Partially functional | FS-04 |
| 2 | Capability and compatibility | Partially functional | **FS-01** |
| 3 | Best and worst conditions | Fully functional | - |
| 4 | Settings and calibration | Fully functional | FS-05 |
| 5 | Operation and capacity | Partially functional | FS-01 |
| 6 | Wear, service and breakdown | Partially functional | FS-01, FS-02 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter, cold and storm exposure | Fully functional | - |
| 9 | Crop, livestock and storage interaction | Partially functional | FS-02 |
| 10 | Resale, auction and NAV | Fully functional | FS-03 |
| 11 | Failure modes and recovery | Partially functional | FS-01 |
| 12 | Profit, invariants and repeatability | Not verifiable | - |

Findings: **0 Critical, 1 High, 3 Medium, 1 Low** - see [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
2. [stage-02-capability-compatibility.md](stage-02-capability-compatibility.md)
3. [stage-03-best-worst-conditions.md](stage-03-best-worst-conditions.md)
4. [stage-04-settings-calibration.md](stage-04-settings-calibration.md)
5. [stage-05-operation-capacity.md](stage-05-operation-capacity.md)
6. [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
7. [stage-07-repair-parts.md](stage-07-repair-parts.md)
8. [stage-08-winter-cold-storm.md](stage-08-winter-cold-storm.md)
9. [stage-09-crop-livestock-interaction.md](stage-09-crop-livestock-interaction.md)
10. [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
11. [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
12. [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

Verification and evidence basis: [verification.md](verification.md).
