# Audit index — Flower enterprise budget (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Bunch crops, grades, florist channels and a cooler asset in NAV exist; graded-lot settlement posts once. Economic result: No entity economics evidence; margin is invisible to observation and there is no demand gate.

**Core gap:** FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`.

Verdict after renewal: **Partially functional**. Core-gap summary: FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate.

## Stages

- [Stage 1 — Identity and discovery of the enterprise result — flower budget](stage-01-identity-and-discovery-of-enterprise-result.md)
- [Stage 2 — Bunch revenue by grade — flower budget](stage-02-bunch-revenue-by-grade.md)
- [Stage 3 — Seed/plug and fertility costs — flower budget](stage-03-seed-plug-and-fertility-costs.md)
- [Stage 4 — Per-cut labour and cutter hire — flower budget](stage-04-per-cut-labour-and-cutter-hire.md)
- [Stage 5 — Cooler, grading, packaging and cull costs — flower budget](stage-05-cooler-grading-packaging-cull-costs.md)
- [Stage 6 — Demand capacity and unsold bunches — flower budget](stage-06-demand-capacity-and-unsold-bunches.md)
- [Stage 7 — Single posting of cash and receivables — flower budget](stage-07-single-posting-cash-receivables.md)
- [Stage 8 — NAV and asset treatment — flower budget](stage-08-nav-and-asset-treatment.md)
- [Stage 9 — Observation and auditability of the margin — flower budget](stage-09-observation-and-auditability-of-margin.md)
- [Stage 10 — Failure modes and recovery — flower budget](stage-10-failure-modes-and-recovery.md)
- [Stage 11 — Profit, invariants and repeatability — flower budget](stage-11-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
