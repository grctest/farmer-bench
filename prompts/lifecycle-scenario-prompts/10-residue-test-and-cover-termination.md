# Prompt: The residue-test and cover-termination farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a farmer terminates a cover crop in spring, grazes or plows it down, and waits on a residue test before planting or selling the next crop**. The purpose is to find out whether this spring field hand-off works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Nutrients and fertilizer` and `#Crop quality and rotation memory` — cover-crop nitrogen credits and residue.
- `lat.md/crop-operations.md#Interventions` — planting windows, termination and field operations.
- `lat.md/precision-agronomy.md#Soil testing` — lab tests, lag and sample outcomes.
- `lat.md/compliance-trade.md#Food safety` — residue tests that gate a saleable lot.
- `lat.md/crops.md#Soil` — soil temperatures and the spring window.

From these documents first, understand how a companion crop contributes nitrogen, how termination banks that credit, and how a residue test is scheduled, priced and consumed.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer preparing a field after a cover crop. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Plant a cover crop, decide whether to graze or terminate it, check the resulting nitrogen credit/residue, run and cancel a residue test where relevant, then plant the next crop within the weather window. Record what the field will and will not allow.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real field/nutrient/timing effect, not a notice-only result):

1. **Orientation** — do `get_intercrop_status`, `get_residue_status` and field status expose the companion crop, cover biomass, N credit, residue state and next enabling tool?
2. **Planting the cover** — does `plant_intercrop` debit the right seed cost and create the companion record for clover/vetch/cereal rye?
3. **Grazing** — does `graze_cover_crop` convert standing forage to feed and manure with the right cap and paddock rest?
4. **Termination** — does `terminate_intercrop` bank a biomass-scaled (capped) nitrogen credit and residue exactly once per crop year, and update the field/rotation memory?
5. **Spring window** — after termination, does the planting-window / soil-temperature gate see the updated field state rather than the pre-termination one?
6. **Residue test** — does `run_residue_test` charge the lab fee, set the lag and produce a real outcome that gates the lot; does `cancel_residue_test` refund/reschedule correctly?
7. **Residue-status read** — does `get_residue_status` report the pending/current test and the next enabling tool, without leaking hidden results?
8. **Sellability** — does a residue-failed lot become unsellable and route to `dispose_residue_failed_lot` instead of any sale outlet?
9. **Multi-year persistence** — does the companion credit persist across the year boundary and not double-count on the next season?
10. **Evidence** — does a fixed-seed spring exercise show the cover terminated, test resolved and next crop planted/blocked correctly, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the intercropping and residue helpers are wired and whether their state gates later operations. Specifically verify:

- `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`, `#plantIntercrop`, `#grazeCoverCrop`, `#terminateIntercrop`, `#intercropFactor`
- `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` (`plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `get_intercrop_status`)
- `src/farmbench/tools/registry/food-safety-residue-lab.ts` (`run_residue_test`, `cancel_residue_test`, `dispose_residue_failed_lot`)
- `src/farmbench/tools/registry/quotes.ts` — `get_residue_status`
- `src/farmbench/engine/food-safety.ts#residueTestRequired`, `#residueTestOutcome`
- Confirm fields with an active companion cannot be terminated twice in a crop year, and a pending test blocks the sale path until resolved.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the cover-crop termination and residue-test hand-off. Do not audit unrelated crop production mechanics beyond what the companion/residue state touches. Do not weaken a timing or food-safety gate; report the gap instead. Expected rejections (already terminated, test pending) are successful outcomes; a silent credit or sellable failed lot is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/residue-test-and-cover-termination/` under `prompt_results/`. Within it create markdown documents mapping each stage of the spring hand-off loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed spring exercise showing the observed result.
