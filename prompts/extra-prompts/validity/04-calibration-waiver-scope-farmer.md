# Prompt: The calibration-waiver-scope farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: deviation reviews cannot keep a band green past their scope**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity.md#Calibration and performance` — how calibration bands are defined, evaluated and accepted, and what a deviation review is allowed to waive.

From these documents first, understand how the world, the four-phase clock, the relevant validity contract, and the public tool surface are supposed to work, and what scoped deviation reviews are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a fixed-seed season, evaluate the calibration bands, and then try to keep an out-of-range band green by attaching an expired, wrong-range or wrong-sourceVersion deviation review. You do not edit band values or fabricate a review. The audit is not about whether the farm is broadly profitable; it is about whether deviation-review scope enforcement is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the calibration docs; does the agent see the bands, their ranges and the deviation-review rules?
2. **Band evaluation** — from a `--seed 1` run, are all calibration bands actually evaluated against observed values?
3. **Deviation lookup** — trace how a deviation review is found for an out-of-range band.
4. **Scope validation** — does the lookup check the review's range and sourceVersion against the band?
5. **Expiry check** — does an expired review stop keeping a band green?
6. **Waiver probe** — attach an out-of-range and a wrong-sourceVersion review; does the band still pass?
7. **Acceptance gate** — trace the aggregate acceptance decision; is any improperly waived band rejected?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that waivers respect scope, or is the review advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** expired, out-of-range or wrong-sourceVersion reviews may still be accepted. Specifically verify:

- `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS` — are bands and their valid ranges defined and consulted?
- `src/farmbench/validity/calibration.ts#evaluateCalibrationBands` — find its live callers; does it run on release?
- `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` — does it fail closed on a bad waiver?
- `src/farmbench/validity/calibration.ts#CALIBRATION_DEVIATION_REVIEWS` — are reviews keyed with scope metadata that is actually checked?
- `src/farmbench/validity/calibration.ts#deviationReviewFor` — does it reject expired, out-of-range and wrong-sourceVersion reviews?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where calibration waiver scope directly changes them. The lens is whether deviation-review scope enforcement is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/calibration-waiver-scope/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
