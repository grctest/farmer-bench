# Prompt: The stored-quality-aging farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: nightly storability loss regrades grain and drying should recover sale price**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Crop quality and rotation memory` — stored quality, grade memory and storability loss over days.
- `lat.md/season-workflows.md` — the nightly tick, storage decisions and seasonal timing of sales.
- `lat.md/enterprise-economics.md` — how a regraded stored lot is priced at the elevator.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a stored-grain quality sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this storage-aware grain farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches stored quality degrade day by day, chooses when to dry or to sell, and verifies that aging and reconditioning change the realized price. It does not audit field agronomy, livestock or home life; storage-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether quality-aging value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` show stored days, current grade and expected degradation before the agent decides?
2. **Nightly aging** — trace `advanceStoredCropQuality` and the `agronomy.ts` nightly call; does storage quality actually change each day?
3. **Grade after days** — check `grainGradeAfterStorageDays`; is the regrade written onto the sellable lot?
4. **Drying recovery** — check `grainGradeAfterDrying`; does drying restore grade and therefore price?
5. **Tool exposure** — can the agent invoke storage and drying tools through the public dispatcher before a sale?
6. **Settlement coupling** — does the elevator price use the regraded value, not the original harvest grade?
7. **Timing payoff** — under `--seed 1`, compare early sale, late-aged sale and dried-late sale; the cash gaps must be real.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `grainGradeAfterStorageDays` and `grainGradeAfterDrying` may compute a grade that never reaches the sale, leaving `advanceStoredCropQuality` as an unobserved nightly mutation. Specifically verify:

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` — is it called nightly and does it mutate stored lots?
- `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` — find live callers; does the result reach settlement?
- `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` — does reconditioning change the price the buyer pays?
- `src/farmbench/engine/agronomy.ts` — confirm the nightly call is wired into the season loop, not a dead helper.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit bin geometry, drying fuel economics or general nutrient plans except where a stored-quality sale directly changes them. The lens is whether nightly aging and drying recovery are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
