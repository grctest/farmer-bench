# Flower enterprise budget — entity readiness audit

Prompt: `prompts/plan-prompt/finance-08-flower-enterprise-budget.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — bunch identity, florist channels, cooler asset, demand cap tool, per-cut labour posting and a ledger-derived budget/observation exist; the annual demand cap is not enforced at every flower outlet and the budget is not year-scoped (revenue, cull and cooler costs double-count across seasons). |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-discovery.md](stage-1-identity-and-discovery.md) · [stage-2-bunch-revenue-by-grade.md](stage-2-bunch-revenue-by-grade.md) · [stage-3-seed-plug-fertility-costs.md](stage-3-seed-plug-fertility-costs.md) · [stage-4-per-cut-labour-and-hire.md](stage-4-per-cut-labour-and-hire.md) · [stage-5-cooler-grading-packaging-cull.md](stage-5-cooler-grading-packaging-cull.md) · [stage-6-demand-capacity-and-unsold.md](stage-6-demand-capacity-and-unsold.md) · [stage-7-single-posting.md](stage-7-single-posting.md) · [stage-8-nav-and-assets.md](stage-8-nav-and-assets.md) · [stage-9-observation.md](stage-9-observation.md) · [stage-10-failure-modes.md](stage-10-failure-modes.md) · [stage-11-profit-invariants.md](stage-11-profit-invariants.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` · `#flowerEnterpriseObservation` · `#floristDemandCapBunches` · `#flowerDemandHeadroom` · `#settleFloristDemand` · `#advanceFlowerEnterpriseNight` · `src/farmbench/engine/flower-contract.ts` · `src/farmbench/engine/flower-quality.ts` · `src/farmbench/engine/labor.ts#postFlowerCutLabour` · `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` · `src/farmbench/tools/registry/diversification.ts` (`get_flower_enterprise_budget`, `settle_florist_demand`).
