# Grain dryer (`grain_dryer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-35-grain-dryer.md`
Evidence base: **source-only** (no runtime probe, no test suite, no live model provider).
Recorded context: seed `gd-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. No run executed.

## Overall verdict

**Partially functional.**

Batch planning, the engine bushel cap, calibrated fuel rate, moisture shrink, heat damage, wet-holding, destination capacity/safety, commercial-fee comparison and the Night `grain_dryer_controller` are implemented with live callers. But the `grain_dryer` fixed asset itself has no acquisition, repair/service or disposal tool: `state.dryer` is never created in a standard run, drying runs on the provisional fallback, the controller idles with `AUTOMATION_NO_DRYER`, and the asset is absent from NAV, observation, weather/flood exposure and invariants. There is also no wear/hazard pass.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed 365-day run).

## Stage matrix

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Partially functional | **GD-06** |
| 2 | Capability and compatibility | Fully functional | - |
| 3 | Best and worst conditions | Fully functional | - |
| 4 | Settings and calibration | Partially functional | GD-01 |
| 5 | Operation and capacity | Fully functional | - |
| 6 | Wear, service and breakdown | Partially functional | GD-05 |
| 7 | Repair and parts | Partially functional | GD-07 |
| 8 | Winter, cold and storm exposure | Partially functional | GD-07 |
| 9 | Crops, livestock and storage interaction | Fully functional | - |
| 10 | Resale, auction and NAV | Partially functional | GD-06 |
| 11 | Failure modes and recovery | Partially functional | GD-06, GD-07 |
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
9. [stage-09-crop-storage-interaction.md](stage-09-crop-storage-interaction.md)
10. [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
11. [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
12. [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

Verification and evidence basis: [verification.md](verification.md).
