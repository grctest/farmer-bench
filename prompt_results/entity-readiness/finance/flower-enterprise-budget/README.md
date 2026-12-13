# Flower enterprise budget - entity readiness audit

Entity: `flower_enterprise_budget` ("Flower enterprise net margin and settlement").
Method: source-only re-audit of current `src/` on 2026-12-13; no tests, dispatcher probes,
live providers or runtime runs were executed.

## Verdict

- Overall: **Partially functional** (technical support), **not established** (economics).
- Technical support: a bunch-basis flower enterprise exists with a live budget, a demand
  ledger, a florist settlement tool, Night notices and an observation view. The budget's
  cost stack is incomplete (no seed/plug, fertility or cutter-hire cost), the demand cap is
  bypassable at other flower outlets, and the florist settlement consumes pledged lots
  without the lien guard.
- Economic viability: not established. No fixed-seed 365-day flower year was executed and
  no flower-enterprise committed artifact proves a positive margin; the scripted
  `bunch/ac x price/bunch` gross is not realised margin.

## Fixed audit setup

- Seed/ruleset/scenario/horizon: none executed (source-only). Runtime: not re-probed.

## Severity counts

- Critical: 0 (the prompt's dated "no flower enterprise" premise is stale; not re-reported)
- High: 3 (FBE-07, FBE-08, FBE-09)
- Medium: 2 (FBE-10, FBE-11)
- Low: 0

## Prior caveats re-checked

- FBE-05 (cooler NAV): **resolved** - the cooler is a registered infrastructure asset counted
  once by `computeNav` (`infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`,
  `infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`).
- "No flower enterprise / no bunch crop": **stale**. `flower-enterprise.ts` exists and has live
  callers in `registry/diversification.ts`, `engine/observe-views.ts` and
  `engine/labor-system.ts`.
- FBE-02/FBE-04 (helpers without live callers, incomplete cost stack): helpers now have live
  callers; the cost stack is still incomplete (FBE-07).
- FBE-03 (margin invisible to observation): **resolved** - `buildObservation` carries
  `flowerEnterprise` (`observe-views.ts` ~4682/5154/3659).
- FBE-06 (no demand gate): **partially resolved** - a demand ledger and cap exist on the
  florist settlement tool, but not at the other flower outlets (FBE-08).

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-identity-discovery.md](stage-1-identity-discovery.md) | 1. Identity and discovery |
| [stage-2-bunch-revenue-grade.md](stage-2-bunch-revenue-grade.md) | 2. Bunch revenue by grade |
| [stage-3-seed-fertility.md](stage-3-seed-fertility.md) | 3. Seed/plug and fertility |
| [stage-4-labour-hire.md](stage-4-labour-hire.md) | 4. Per-cut labour and cutter hire |
| [stage-5-cooler-grading-cull.md](stage-5-cooler-grading-cull.md) | 5. Cooler, grading, packaging, cull |
| [stage-6-demand-capacity.md](stage-6-demand-capacity.md) | 6. Demand capacity and unsold bunches |
| [stage-7-single-posting.md](stage-7-single-posting.md) | 7. Single posting of cash/receivables |
| [stage-8-nav-treatment.md](stage-8-nav-treatment.md) | 8. NAV and asset treatment |
| [stage-9-observation.md](stage-9-observation.md) | 9. Observation and auditability |
| [stage-10-failure-modes.md](stage-10-failure-modes.md) | 10. Failure modes and recovery |
| [stage-11-profit-repeatability.md](stage-11-profit-repeatability.md) | 11. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Sources read, commands not run, evidence classes |

## Primary source anchors

- `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`,
  `#flowerEnterpriseObservation`, `#floristDemandCapBunches`, `#flowerDemandHeadroom`,
  `#settleFloristDemand`, `#disposeFlowerLot`, `#advanceFlowerEnterpriseNight`.
- `src/farmbench/tools/registry/diversification.ts#get_flower_enterprise_budget`,
  `#settle_florist_demand`.
- `src/farmbench/catalog/economics.ts#cropEconomicIndicators`, `#grossRevenueCentsPerAcre`,
  `#seedCostCentsPerAcre`, `#nitrogenCostCentsPerAcre`, `#provenanceGaps`.
- `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `#settleWorkerPay`;
  `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`,
  `#FLOWER_COOLER_CAPITAL_CENTS`; `src/farmbench/engine/scoring.ts#computeNav`.
