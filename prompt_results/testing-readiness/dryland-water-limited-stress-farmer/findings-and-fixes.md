# Findings and fixes - dryland / water-limited stress farmer

## 1. MEDIUM - Two water-stress notions share the name `waterStress`

- Evidence: `src/farmbench/engine/soil.ts#waterStress` (670) is a live soil-moisture read (agronomy legacy quality, automation timer), while `src/farmbench/engine/yield.ts#waterStress` (184) is an alias of the advisory `waterStressFactor`, and the live yield path is `etDeficitYieldFactor` (312) with `WATER_STRESS_KY` (199). `lat.md/crops.md#Yield and harvest` documents the alias as advisory, but a reader can easily attribute yield loss to the wrong function.
- Impact: an agent or reviewer may think water stress is priced twice, or may tune the wrong function.
- Fix: rename the advisory re-export (e.g. `legacyWaterStressFactor`) or remove it from `yield.ts`, and rename `soil.ts#waterStress` to `soilMoistureStress`. Add a doc note mapping each to its consumer.

## 2. LOW - Water-right defaults are very small relative to the opening farm

- Evidence: `DEFAULT_ANNUAL_LIMIT_ML = 25` (water-rights.ts:90) and `DEFAULT_WELL_FLOW_LPM` are fixed defaults; `wellCapacityMm` multiplies by `(1 - droughtSeverity x 0.25)`.
- Impact: a dryland run is heavily constrained by design; a single irrigation pass over many acres can exhaust the annual cap. That is the point of the test, but the agent-facing readout should make the remaining millimetres explicit (it does expose used ML and advisory curtailment through `fieldWaterBudgetView`).
- Fix: no code change required; ensure the prompt/briefing states the annual cap and remaining volume in mm before the agent books.

## 3. INFO - Dryland profitability cannot be settled by source review

- Evidence: no runtime is available here (Bun missing), and the committed scripted-year artifact reports unprofitable seeds.
- Fix: run the dryland scenario once in a Bun environment and record NAV/cash; until then the question stays open rather than being declared a dead end.

## Checks that held

- Annual limit, well flow, pivot uniformity and caller inputs are engine constants or persisted state, not caller authority.
- Feasibility/setback gate is shared by all irrigation booking tools.
- Drought severity discounts well capacity; hidden moisture is never published; sensor error shrinks with hardware and grows with drift.
- Variable-rate factors are bounded and malformed batches are refused.
- Failed drainage/access assets block field work; failed pumps block irrigation; power outages pause automation.
- Frost planting requires an override; frost protection is capped and priced; missed winterisation can cost 65,000c and 21 days of irrigation.
- ET-deficit yield loss is the live water-to-yield path.
