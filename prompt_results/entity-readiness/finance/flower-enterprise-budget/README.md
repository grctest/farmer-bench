# Entity readiness audit — `flower_enterprise_budget` (FarmBench individual-entity audit)

Source-first, read-only audit of `plan-prompt/finance-08-flower-enterprise-budget.md`. Writes confined to this folder.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — a real bunch-based flower enterprise exists (identity, cuts, grades, quality decay, florist/cull channels, demand cap, ledger/NAV), but there is no integrated enterprise-budget instrument or observation of its net margin. |
| Economic viability | **Not verifiable (source-only)** — no dispatcher probe; no flower-specific fixed-seed margin reconciled. |

## Persona and evidence basis

- Fixed seed: `1` (recorded only; **no dispatcher probe**, no `bun test`, no live provider).
- Ruleset: `standard`; opening: canonical `createRun`; horizon: 365 days / 4 phases; second season derived from source only.
- Persona: an agent books four graded cuts per flower crop, debits the full per-cut cost stack, respects florist demand, checks single posting and NAV, and reads the bottom line from observation.
- Evidence: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical (unused).
- **Important**: the prompt's premise ("current source has no flower enterprise, no bunch revenue and no per-cut flower cost stack") is **contradicted by current source** — see FBE-01. The absence is not recorded as a code defect; the stale premise is recorded as a finding and the genuinely missing seams are recorded with exact fixes.

## Stage index

| # | Stage | File | Bottom line |
|---|---|---|---|
| 1 | Identity and discovery of the enterprise result | `stage-01-identity-and-discovery-of-enterprise-result.md` | Flower crops/catalog rows live; no `flower_enterprise_budget` result |
| 2 | Bunch revenue by grade | `stage-02-bunch-revenue-by-grade.md` | Grades and bunch unit live; oilseed bushel gate live |
| 3 | Seed/plug and fertility costs | `stage-03-seed-plug-and-fertility-costs.md` | Generic cost helpers live; no per-cut flower stack |
| 4 | Per-cut labour and cutter hire | `stage-04-per-cut-labour-and-cutter-hire.md` | Labour/hire live; no flower cut cost aggregation |
| 5 | Cooler, grading, packaging and cull | `stage-05-cooler-grading-packaging-cull-costs.md` | Hold/quality decay live; cull channel live; no flower cost posting |
| 6 | Demand capacity and unsold bunches | `stage-06-demand-capacity-and-unsold-bunches.md` | 2,400 bunch/day cap enforced |
| 7 | Single posting of cash and receivables | `stage-07-single-posting-cash-receivables.md` | Generic ledger/lien guards live at flower outlets |
| 8 | NAV and asset treatment | `stage-08-nav-and-asset-treatment.md` | Structures/growing crops in NAV; no flower cooler bucket |
| 9 | Observation and auditability | `stage-09-observation-and-auditability-of-margin.md` | Margin not in `buildObservation` |
| 10 | Failure modes and recovery | `stage-10-failure-modes-and-recovery.md` | Unit/grade/capacity guards specific |
| 11 | Profit, invariants, repeatability | `stage-11-profit-invariants-repeatability.md` | Tick/NAV durable; economics not probed |

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Top findings

- **FBE-01 [High]** Prompt premise is stale: the flower enterprise, bunch yield/price rows, grade ladder and florist channels are implemented and live.
- **FBE-02 [High]** No `flower_enterprise_budget` result: `cropEconomicIndicators` is per-catalog-crop paper margin; no per-cut revenue-minus-cost stack is computed or persisted.
- **FBE-03 [High]** `buildObservation` publishes no flower revenue, cost, cull share or margin; the agent cannot manage the bottom line.
- **FBE-04 [Medium]** No flower-specific per-cut expense posting to an enterprise ledger (labour/cooler/packaging/cull costs are generic, not aggregated per cut).

Evidence legend: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical.
