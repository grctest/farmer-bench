# Stage 6 — Wiring

The agent needs the stone and rock helpers called at harvest and settlement, not merely exported. **Works for the two named helpers:** both are wired into `crop-completion.ts`, but a family of published grading helpers and the environmental-lens counterfactual remain test-only, so the wider "stone quality" story is supported by dead code.

## What works

- `crop-completion.ts` imports `rockIngestionOutcome` (`:47`), `stoneBruiseDockagePct` (`:71`) and `stoneDamageProbability` (`:72`) and calls them at `:911-912`, `:967-974` and `:1253`. `applyHarvestDowntime` is imported from `harvest.ts` and called at `:977-982`. This is a live harvest→settlement chain, not an exported-only helper.
- `initialStoneLoadForTexture` is called by the opening-scene builder at `src/farmbench/engine/scenario.ts:442-445`, and `stone_pick` field work is committed at `src/farmbench/engine/crop-operations.ts:1182` and `src/farmbench/engine/scheduler/zone-commit.ts:149`.
- `stone_pick` is a valid work-order operation (`src/farmbench/engine/scheduler/work-orders.ts:28`), bound to `machine_operator` capacity by `src/farmbench/engine/scheduler/index.ts:200`. [[lat.md/enterprise-economics#Varieties and soil grading]]

## What is broken or missing for an AI agent

- **F-07:** `compactionYieldFactor` (`soil-grading.ts:125-130`), `stoneQualityFactor` (`:162-170`), `limeStalenessYieldFactor` (`:270-272`) and `soilGradingQualityFactor` (`:288-296`) are imported only by `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:33-37,285-309`. `environmentalLensCounterfactual`/`evaluateEnvironmentalLenses` in `src/farmbench/runner/lifecycle-drivers.ts` have no production caller.
- **F-02/F-01:** the mitigation inputs (trap engagement) and the mitigation effect (downtime blocking) are unwired at the tool/capacity layer even though the harvest helper is wired.
- The `crop-completion.ts` wiring applies dockage twice (F-04), so "wired" does not yet mean "correctly settled".

## How to fix

1. Route `soilGradingQualityFactor` into `settledValueFactor` at `crop-completion.ts:1087-1095` as the single grading curve, or delete the dead helpers so docs stop claiming they settle.
2. Wire `evaluateEnvironmentalLenses` into a validity/driver band with a harvest-and-sell counterfactual rather than static NAV transforms. [[lat.md/validity#Calibration and performance]]
3. Close F-01/F-02 at the tool/capacity layer so the wired harvest helper has an agent-controllable input and a real effect.

## Evidence

`src/farmbench/engine/crop-completion.ts:47,71-72,911-912,967-982,1087-1095,1253`; `src/farmbench/engine/scenario.ts:442-445`; `src/farmbench/engine/crop-operations.ts:1182`; `src/farmbench/engine/scheduler/work-orders.ts:28`; `src/farmbench/engine/soil-grading.ts:125-130,162-170,270-296`; `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:33-37,285-309`. [[lat.md/simulation#Tick ordering]] Probe unavailable (shared-mount EIO).
