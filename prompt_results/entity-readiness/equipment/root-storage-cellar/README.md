# Ventilated root cellar / root store (`ROOT-STORAGE-n` / `ROOT-STORE-n`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-34-root-storage-cellar.md`
Evidence base: **source-only** (no runtime probe, no test suite, no live model provider).
Recorded context: seed `rc-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. No run executed.

## Overall verdict

**Partially functional.**

Root-store creation (explicit and auto-create), cwt/t/short-ton accounting, occupancy and overflow, grain refusal, Night rot/grade decay, clamp-condition multipliers, frost exposure, storm/repair, sale/NAV and lot conservation are implemented with live callers. The main gap is that the cellar's holding temperature and humidity are caller-supplied readings persisted as truth and used to price decay (no weather/ventilation-derived authority), so an agent can always report the ideal band. Cure/hold staging, failed-structure spoilage for roots, and the build tool's domain remain Medium.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed 365-day run).

## Stage matrix

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Partially functional | RC-01, RC-08 |
| 2 | Capability and compatibility | Fully functional | RC-07 |
| 3 | Best and worst conditions | Partially functional | RC-03 |
| 4 | Settings and calibration | Partially functional | **RC-05**, RC-03 |
| 5 | Operation and capacity | Fully functional | - |
| 6 | Wear, service and breakdown | Partially functional | RC-04 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter, cold and storm exposure | Fully functional | - |
| 9 | Crops, livestock and storage interaction | Fully functional | - |
| 10 | Resale, auction and NAV | Fully functional | RC-06 |
| 11 | Failure modes and recovery | Partially functional | RC-04 |
| 12 | Profit, invariants and repeatability | Not verifiable | - |

Findings: **0 Critical, 1 High, 4 Medium, 2 Low** - see [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [stage-01-identity-creation.md](stage-01-identity-creation.md)
2. [stage-02-capability-units.md](stage-02-capability-units.md)
3. [stage-03-best-worst-conditions.md](stage-03-best-worst-conditions.md)
4. [stage-04-settings-calibration.md](stage-04-settings-calibration.md)
5. [stage-05-operation-capacity.md](stage-05-operation-capacity.md)
6. [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
7. [stage-07-repair-parts.md](stage-07-repair-parts.md)
8. [stage-08-winter-frost-storm.md](stage-08-winter-frost-storm.md)
9. [stage-09-crop-storage-interaction.md](stage-09-crop-storage-interaction.md)
10. [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
11. [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
12. [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

Verification and evidence basis: [verification.md](verification.md).
