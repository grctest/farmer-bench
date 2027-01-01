# Prompt: The three-year rotation and fertility farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-year lifecycle: a farmer plans and executes a multi-year crop rotation, using cover crops, nutrient credits and soil tests to protect yield and fertility across years**. The purpose is to find out whether the long-run rotation/fertility feedback works end-to-end through the public tool surface — not whether a single year is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Crop quality and rotation memory` — rotation history carry-over and disease/pest memory.
- `lat.md/crops.md#Nutrients and fertilizer` and `lat.md/land-water.md#Crop history and rotation` — N/P/K dynamics and crop-rotation penalties.
- `lat.md/crops.md#Soil` — organic matter, compaction and soil health.
- `lat.md/precision-agronomy.md#Soil testing` — annual tests and advisory inputs.
- `lat.md/crops.md#Tillage strategy and field plans` — tillage/cover-crop interactions over years.

From these documents first, understand what carries between years, what a poor rotation costs, and how soil/test feedback should change next year's crop choice.

The prompt requires a **multi-year horizon** — use `--days 730` or `--days 1095`.

## 2. Adopt the persona

Adopt the perspective of an AI agent running one field (or the home farm) over three crop years. Use a fixed seed (for example `--seed 1`) and a multi-year horizon through the public tool surface; do not invoke a live model provider without explicit operator authorization. Plan a rotation, plant and harvest it, use a cover crop and/or manure, test the soil, and then choose the next year's crop based on the actual field history and nutrient state. Compare a continuous-corn control with the planned rotation.

## 3. Trace the multi-year operational loop

Walk each stage across the years and check whether the decisions actually change outcome (not notice-only):

1. **Orientation** — can the agent see the field's prior-crop history, rotation penalty, nutrient levels, compaction and soil organic matter?
2. **Year-one plan** — does the agent choose a crop based on rotation acceptance and the field plan rather than a free choice, and does the planner record it?
3. **Harvest and residue** — does the harvest write the crop into field history, adjust residue/nutrients and set the subsequent rotation penalty?
4. **Cover crop / amendment** — do cover-crop N credits, manure and lime change the next year's nutrient and yield state as documented?
5. **Soil tests** — do soil tests produce day-appropriate, uncertain-but-real N/P/K/pH readings that change the plan?
6. **Disease/pest memory** — does a disease/pest from year one carry into the next year where the rotation allows it (and get interrupted by a non-host)?
7. **Tillage/traffic** — does the rotation/tillage choice affect compaction, erosion and organic matter over the years?
8. **Yield response** — does a diverse rotation actually produce a different yield/economic outcome from continuous corn, on the same weather/seed?
9. **Year boundary** — does the history carry correctly across the year boundary and remain visible without double counting?
10. **Evidence** — does the three-year comparison show the rotation advantage/cost, or is the memory cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the rotation/fertility history is persisted and consulted. Specifically verify:

- `src/farmbench/engine/field-history.ts#rotationAcceptance`, `#rotationDiversityIndex`, `#rotationPenaltyForFieldZone`, `#yearsSinceHistoryCrop`, `#withFieldHistoryOncePerCropYear`, `#cropHistorySequence`
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`, `#chopStrawNutrientReturnKgHa`
- `src/farmbench/engine/intercropping.ts#plantIntercrop`, `#terminateIntercrop`
- `src/farmbench/engine/soil-test.ts` / `src/farmbench/engine/soil.ts` — test readings, organic matter, compaction and pH
- `src/farmbench/engine/soil-amendments.ts` — manure/compost/lime carry-over
- Confirm a multi-year run with the same weather/seed still shows the rotation penalty/diversity effect, and that field history does not reset at a year boundary.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the multi-year rotation and soil-fertility feedback loop. Do not audit unrelated crop production mechanics beyond what the rotation carries. Do not weaken a rotation or nutrient gate; report the gap instead. Expected yield drags after a poor rotation are successful outcomes; a silent reset is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/three-year-rotation-and-fertility/` under `prompt_results/`. Within it create markdown documents mapping each year/stage of the rotation, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, per-year notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed multi-year rotation exercise showing the observed result.
