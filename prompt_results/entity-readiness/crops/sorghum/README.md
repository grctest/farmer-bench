# Sorghum (`sorghum`, "Sorghum (millet)") — FarmBench individual-entity readiness audit

Prompt: `prompts/plan-prompt/crops-06-sorghum.md`.
Report folder: `prompt_results/entity-readiness/crops/sorghum/`.

## Persona / evidence record

- Seed: `1` (declared for the audit lens; **no runtime run was executed**).
- Ruleset: `realism_v1`. Opening: canonical `standard` opening state.
- Horizon: 365 days / 4 phases / 1,460 ticks.
- Evidence classes used: **source-verified** (current source/docs), **historical** (prior
  report in this folder, used only as a lead), and **source-derived arithmetic**.
  No **runtime-probed** evidence was produced. No dispatcher probe, no tests, no live
  model provider were run.

## Verdict

- **Overall: Partially functional.**
- **Technical support: mostly functional.** The crop resolves end to end through
  catalog → stand → ET-deficit water stress → nutrient uptake → harvest lot → graded
  sale → Night storage → ledger/NAV. The advertised drought hedge is real in source:
  `WATER_STRESS_KY.sorghum.overall = 0.65` is selected by `waterStressCropIdFor`
  and consumed by `etDeficitYieldFactor` through `etWaterQualityFactor` on every
  agronomy tick, and is strictly flatter than corn (`overall 1.3`, `VT_R1 1.5`).
  The 38 °C upper GDD ceiling is a live `gddForDay`/`heatStressFactor`/flowering-heat
  threshold. Four capability gaps prevent "fully functional": no direct/CSA or
  food-hub channel lists sorghum; no replant trigger; no RMA/insurance final-planting
  profile; and a fixed 56 lb/bu test weight that disables the test-weight quality
  channel.
- **Economic viability: Not verifiable.** No fixed-seed 365-day sorghum run was
  executed (operator forbids tests/probes), and no sorghum-vs-corn hot/dry economic
  lane was measured. The hot/dry advantage is a structural property of the Ky table
  and heat ceiling, not a measured profit result.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 5 |
| Low | 4 |
| **Total** | **10** |

Top findings: SG-01 (High, direct/CSA + food-hub + co-op outlets omit sorghum),
SG-02 (Medium, `ip_sorghum` has no `allowedCropIds`), SG-03 (Medium, no sorghum
replant trigger), SG-04 (Medium, no RMA final-planting profile for sorghum),
SG-05 (Medium, fixed test weight kills the sorghum test-weight quality channel).

## Section 3 stage index (one document per stage)

| # | Stage | Gates | Result |
|---|---|---|---|
| 1 | [Identity, catalog and discovery](stage-01-identity.md) | E/R/X/F/O/S/P pass | fully functional |
| 2 | [Site and soil](stage-02-site-soil.md) | all pass | fully functional |
| 3 | [Nutrition](stage-03-nutrition.md) | all pass (one Low drift) | fully functional |
| 4 | [Weather and climate](stage-04-weather.md) | all pass | fully functional |
| 5 | [Management practices](stage-05-management.md) | P partial | partially functional |
| 6 | [Planting calendar](stage-06-planting.md) | P partial | partially functional |
| 7 | [Growth and monitoring](stage-07-growth.md) | all pass | fully functional |
| 8 | [Harvest timing](stage-08-harvest-timing.md) | all pass | fully functional |
| 9 | [Harvest execution and grading](stage-09-harvest-execution.md) | F partial | partially functional |
| 10 | [Sale economics by grade](stage-10-sale.md) | R/F partial | partially functional |
| 11 | [Storage and spoilage-to-price](stage-11-storage.md) | all pass | fully functional |
| 12 | [Unsellable and failed output](stage-12-unsellable.md) | all pass | fully functional |
| 13 | [Profit, invariants, repeatability](stage-13-profit.md) | P not verifiable | not verifiable |

Gate key: **E** exposed, **R** reachable, **X** executed, **F** effective,
**O** observable/recoverable, **S** settled/durable, **P** repeatable/economical.

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact
  file/symbol fixes and positive/negative regression scenarios; includes
  "Resolved since prior audit".
- [verification.md](verification.md) — what was read, configuration, what was
  deliberately not done, evidence-class rules, and the source-derived arithmetic
  behind the Jul 5 / frost claim.
