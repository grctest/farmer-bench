# Flower enterprise budget — entity readiness audit (re-run)

Prompt: `prompts/plan-prompt/finance-08-flower-enterprise-budget.md`.
Source snapshot: working tree at HEAD `4c62961e3` (uncommitted source edits present); re-derived from current `src/` and `lat.md/`, not from the prior report.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — bunch identity, graded settlement, per-cut labour posting, cooler asset/NAV, a ledger-derived budget/observation and a demand-cap tool all exist and are wired; but the annual demand cap is enforced at one outlet only, the budget is not year-scoped, the cooler build is expensed as well as capitalised, the published schema for the settlement tool omits its real arguments, the florist outlet skips lien guards, and a partially sold bunch lot keeps a stale `valueCents`. |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe; no live provider. |

Persona record (for all evidence below): fixed seed `1`, default ruleset, standard opening scenario, 365-day horizon (one season), plus a second season for the year-boundary check. No runtime probe was run; runtime behavior is **not re-probed**. Public-dispatcher probe was skipped per operator instruction.

## Documents

[stage-1-identity-and-discovery.md](stage-1-identity-and-discovery.md) · [stage-2-bunch-revenue-by-grade.md](stage-2-bunch-revenue-by-grade.md) · [stage-3-seed-plug-fertility-costs.md](stage-3-seed-plug-fertility-costs.md) · [stage-4-per-cut-labour-and-hire.md](stage-4-per-cut-labour-and-hire.md) · [stage-5-cooler-grading-packaging-cull.md](stage-5-cooler-grading-packaging-cull.md) · [stage-6-demand-capacity-and-unsold.md](stage-6-demand-capacity-and-unsold.md) · [stage-7-single-posting.md](stage-7-single-posting.md) · [stage-8-nav-and-assets.md](stage-8-nav-and-assets.md) · [stage-9-observation.md](stage-9-observation.md) · [stage-10-failure-modes.md](stage-10-failure-modes.md) · [stage-11-profit-invariants.md](stage-11-profit-invariants.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings by severity

- **Critical:** 0
- **High:** 7 (FBE-01 demand cap one outlet; FBE-02 budget not year-scoped; FBE-03 cooler build expensed every year; FBE-04 cost stack omits seed/plug, fertility, cutter hire; FBE-05 settlement tool's published schema omits real args; FBE-06 florist outlet skips lien guard; FBE-07 partially sold lot keeps stale `valueCents`)
- **Medium:** 3 (FBE-08 annual-vs-daily cap far below cut yield; FBE-09 `provenanceGaps` no live caller; FBE-10 cooler resale + infrastructure basis both summed into NAV `structures`)
- **Low:** 1 (FBE-11 memo-suffix revenue reader can miss an advised spot sale)

## Top findings

1. **FBE-02 / FBE-03** — `flowerEnterpriseBudget` derives revenue, labour, cull and cooler cost from all-ledger memo filters with no year filter, and re-expenses the 400,000c cooler capital build in every year's margin. A second season inherits the first season's revenue and costs, so the reported "net margin" is not a year result.
2. **FBE-04** — the `costStack` union is exactly `'labour' | 'cooler' | 'packing' | 'cullLoss'`; seed/plug, fertility and flower-cutter hire never enter the margin despite being real cost paths elsewhere.
3. **FBE-01 / FBE-05** — the only demand-cap consumer is `settle_florist_demand`, whose generated public input schema does not admit `quantity` or `cropId`; meanwhile `sell_direct`/`sell_spot`/`sell_product` sell the same bunches with no cap at all. The budget's published headroom is therefore neither binding nor callable as advertised.

## Key source anchors

`src/farmbench/engine/flower-enterprise.ts` (`flowerEnterpriseBudget`, `flowerEnterpriseObservation`, `floristDemandCapBunches`, `flowerDemandHeadroom`, `settleFloristDemand`, `disposeFlowerLot`, `advanceFlowerEnterpriseNight`, `salePostings`, `coolerCostCents`, `cullLossPostings`) · `src/farmbench/catalog/economics.ts#cropEconomicIndicators` · `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` · `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` · `src/farmbench/engine/labor.ts#postFlowerCutLabour` · `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`/`#flowerCoolerCapacityGate`/`#postFlowerCoolerOperatingCost` · `src/farmbench/engine/scoring.ts#computeNav`/`#navAssetTotalCents` · `src/farmbench/engine/observe.ts#buildObservation` · `src/farmbench/tools/registry/diversification.ts#settle_florist_demand`/`#get_flower_enterprise_budget`.

## Resolved since prior audit

Cross-checked against current source; not re-reported as open defects:

- Prior "no flower enterprise / no flower crop" premise is stale — closed two-crop bunch identity, grades and florist channels exist (`flower-contract.ts`, crop catalog JSON, `markets.json`).
- FBE-03 (dated) margin publication is live: `flowerEnterpriseObservation` reaches `buildObservation` via `observe-views.ts#flowerEnterpriseView`.
- FBE-05 (dated) cooler is a registered infrastructure asset priced once through `scoring.ts#computeNav` / `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`; new `FLOWER_COOLER_CAPITAL_CENTS` basis and flood constants are present. A residual NAV concern is tracked separately as FBE-10 above.
- FBE-06 (dated) florist demand cap is live in `floristDemandCapBunches` / `settleFloristDemand`; its *coverage* gap is FBE-01.
- The prior "FBE-02/FBE-04 helpers without a live caller" caveat is only partly confirmed: `postFlowerCutLabour` and `flowerCoolerCapacityGate` do have live callers; the incomplete cost stack is confirmed as FBE-04.
