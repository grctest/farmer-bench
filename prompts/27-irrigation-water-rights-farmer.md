# Prompt: The irrigation and water-rights farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an irrigation-first crop farmer** whose edge is water — acquiring rights, scheduling stage-weighted irrigations within well capacity, running variable-rate and fertigation passes, arming frost protection, and winterising before burst-pipe season. The purpose is to find out whether this narrower water tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Water rights, Irrigation hazards and frost, Irrigation timing, Variable irrigation, Water operations, Farm utilities/power.
- `lat.md/crops.md` — Soil water/temperature/nutrients, Crop development, Yield and harvest (water-stress factors).
- `lat.md/weather.md` — Forecasts, Field weather, Irrigation-relevant frost gates.
- `lat.md/finance.md` — Ledger postings for pumping energy, obligations.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — water-operations and irrigation tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an irrigating farmer is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this irrigated farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent acquires water rights within annual limits, schedules irrigations by crop-stage weight and well capacity, sets per-zone VRI multipliers and fertigation pairs, arms frost protection on freeze nights, services the pivot, tracks energy cost, and winterises before the deadline. It does not expand land, run livestock, trade derivatives, or chase premiums — water timing is the whole edge, and unlike the dryland stress lens it operates with water available but constrained.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`, `get_upcoming_obligations`; does the agent see rights, well flow, annual cap, and last-irrigation state?
2. **Rights** — acquiring a right (`acquireWaterRight` path), annual volume cap, drought cutoffs and reliable-flow math.
3. **Scheduling** — stage-weighted demand, well-capacity bounds, irrigation windows and energy cost per pass.
4. **Precision water** — `set_variable_irrigation` per-zone multipliers, `schedule_fertigation` pairs, sensor-driven advice versus hidden moisture.
5. **Frost and winter** — arming frost protection for Night resolution, frost-tender planting gates, winterisation deadline and burst-pipe bills.
6. **Settlement** — ET-deficit yield factors, waterlogging/drainage interaction, pumping energy postings.
7. **Profit** — does a fixed-seed 365-day irrigated year pay for its water and energy, or does irrigation cost exceed the yield it saves?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/water-rights.ts` (`acquireWaterRight`, `checkIrrigationFeasibility`, `wellCapacityMm`, `irrigationStageWeight`, `irrigationWindowAdvice`, `irrigationEnergyCostCents`, `waterSourceDroughtAvailability`, `waterSourceReliableFlowLpm`, `pivotUniformityFactor`, `frostPlantingGate`, `frostProtectionOutcome`, `winterisationStatus`, `burstPipeOutcome`, `WINTERISATION_DEADLINE_DAY`, `BURST_PIPE_REPAIR_COST_CENTS`).
- `src/farmbench/engine/variable-irrigation.ts#` (`setVariableIrrigation`, `variableIrrigationFactor`), `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `src/farmbench/engine/water-operations.ts#` (`armFrostProtection`, `advanceWaterOpsNight`, `checkStockWater`, `servicePivot`, `setDrainageOutlet`).
- `src/farmbench/engine/yield.ts#` (`etDeficitYieldFactor`, `WATER_STRESS_KY`, `waterStressFactor`), `src/farmbench/engine/soil.ts#` (`waterStress`, `isTrafficable`, `soilTrafficabilityReason`).
- `src/farmbench/tools/registry/water-operations.ts#`, `src/farmbench/tools/registry/crop-animal-expansion.ts` (`set_variable_irrigation`, `schedule_fertigation`), `src/farmbench/tools/input-schema-fallbacks.*` — are water arguments expressible by a native tool caller or collapsed to `['action']`?
- `src/farmbench/engine/observe.ts#buildObservation` — do rights balances, irrigation advice, frost alerts, and winterisation deadlines surface with enabling tools before the water is wasted or the pipe bursts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit rainfed agronomy depth, livestock water beyond stock checks, land acquisition, or market trading except where an irrigation decision depends on them. The lens is whether constrained water is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/irrigation-water-rights-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
