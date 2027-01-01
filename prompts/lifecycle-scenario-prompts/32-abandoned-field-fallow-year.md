# Prompt: The abandoned-field and fallow-year farmer

You are auditing FarmBench for agentic readiness under **one narrow season-long lifecycle: a field fails so badly that the farmer abandons the crop, chooses a fallow/cover strategy, protects the soil and weeds, and plans the following year**. The purpose is to find out whether the abandon-and-recover path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Crop development` and `#Crop quality and rotation memory` — stand failure, termination and rotation memory.
- `lat.md/crop-operations.md#Interventions` — crop termination, cover crops and field operations.
- `lat.md/land-water.md#Crop history and rotation` — what the failed year writes to history.
- `lat.md/precision-agronomy.md#Pest pressure` — weeds and seedbank after abandonment.
- `lat.md/information-programs.md#Insurance` — prevented planting/crop loss if the failure qualifies.
- `lat.md/crops.md#Nutrients and fertilizer` — nutrient credits/costs of a fallow year.

From these documents first, understand what a farmer can legally do with a failed field and what the long-term consequences are.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer deciding what to do with a failed field. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Let a crop fail (drought, flood, frost or poor stand), decide whether to replant, abandon or plant a cover crop, terminate/maintain the field, record the loss and any insurance claim, and then verify the next-year rotation/seedbank consequences.

## 3. Trace the season-long loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real field/history/cash effect, not a notice-only result):

1. **Orientation** — do field status and observations show the failed stand, the remaining window and the available options (replant, terminate, cover, fallow)?
2. **Abandon decision** — does `abandonZone` / crop termination remove the failed stand cleanly with a reason, or is it a free delete?
3. **Replant or not** — does the replant cost/feasibility reflect the date, seed and remaining yield potential?
4. **Cover/fallow** — does planting a cover crop or leaving the field fallow actually change soil cover, nutrient credit and weed pressure?
5. **Weed/seedbank** — does an abandoned weedy field raise the seedbank and the next-year weed risk?
6. **History** — does the failed/abandoned year get written to field history so rotation and yield next year reflect it?
7. **Insurance/aid** — does a qualifying failure route to crop insurance or prevented planting, and does the claim require the documented evidence?
8. **Soil/nutrient** — does the fallow/cover change soil moisture, nitrate and erosion as documented?
9. **Economics** — does the abandonment choice post the lost seed/input cost and the cash consequence honestly?
10. **Evidence** — does a fixed-seed abandoned-field season show the field history and next-year effect, or is abandonment cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether abandon/terminate/cover are wired to field history and pest/soil systems. Specifically verify:

- `src/farmbench/engine/crop-zones.ts#abandonZone`
- `src/farmbench/tools/registry/field-work.ts` / `crop-animal-expansion.ts` — crop termination and design floors
- `src/farmbench/engine/intercropping.ts#plantIntercrop`, `#terminateIntercrop`
- `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear`
- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#projectWeedSeedbank`
- `src/farmbench/engine/insurance-engine.ts#preventedPlantingCents`
- Confirm an abandoned field cannot still be harvested/sold, and that its history/pest state carries into next year.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the failed-field decision and its downstream/history effects. Do not audit unrelated crop production beyond what abandonment/fallow touches. Do not weaken a kill/elimination gate; report the gap instead. Expected failed stands and lost cost are successful outcomes; a free reset is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/abandoned-field-fallow-year/` under `prompt_results/`. Within it create markdown documents mapping each stage of the abandonment/fallow year, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-stage notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed failed-field exercise showing the observed result.
