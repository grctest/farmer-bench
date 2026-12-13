# Grain bin (hopper) / silo - individual-entity readiness audit

Prompt: `prompts/plan-prompt/equipment-33-grain-bin-and-silo.md`
Entity: `grain_bin_hopper` structure ("Grain bin (hopper)", 1,000 bu) plus `grain_bin` and `silo` infrastructure assets.
Evidence base: **source-only** (no runtime probe, no test suite, no live model provider).
Recorded context: seed `gb-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. No run executed.

## Overall verdict

**Partially functional.**

Bin preparation, 0.6/0.45/1.0 spoilage multipliers, the 180-day freshness clock, wet-holding clocks, night shrink, moisture-mixing spoilage, silo-heating loss, mycotoxin/sample-grade pressure, bin-entry safety, storm/flood damage, structure repair and sale are all wired with live Night/tool callers. Two structural gaps remain: the opening hopper bin is not linked to the `grain_bin`/`silo` assets, so failed-structure spoilage and store refusal never apply to it; and the silo exists only as an infrastructure asset with no bushel capacity, so it cannot store grain at all. The fixed 25 C warm-grain assumption, the resale-anchor/cash-realisation gap and the prep-freshness observation mismatch are Medium.

Technical support: **partial**. Economic viability: **not established** (no fixed-seed 365-day run).

## Stage matrix

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | - |
| 2 | Capability and compatibility | Partially functional | **GB-04**, **GB-05** |
| 3 | Best and worst conditions | Fully functional | GB-02 |
| 4 | Settings and calibration | Partially functional | GB-06 |
| 5 | Operation and capacity | Fully functional | - |
| 6 | Wear, service and breakdown | Partially functional | GB-04 |
| 7 | Repair and parts | Fully functional | - |
| 8 | Winter, cold and storm exposure | Fully functional | GB-02 |
| 9 | Crops, livestock and storage interaction | Fully functional | - |
| 10 | Resale, auction and NAV | Fully functional | GB-03 |
| 11 | Failure modes and recovery | Partially functional | GB-04 |
| 12 | Profit, invariants and repeatability | Not verifiable | - |

Findings: **0 Critical, 2 High, 3 Medium, 1 Low** - see [findings-and-fixes.md](findings-and-fixes.md).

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
