# Prompt: The soil-lab-latency farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: soil-test turnaround, sampling conditions and nitrate credit deliver delayed, noisy value rather than instant ground truth**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/precision-agronomy.md#Soil testing` — composite costs, sampling-condition uncertainty, turnaround, nitrate credit, and IDW interpolation.
- `lat.md/information-programs.md#Information dating` — information artifacts carry their own date arithmetic so staleness is explicit.

From these documents first, understand how the world, the four-phase clock, the soil-lab and information-dating contract, and the public tool surface are supposed to work, and what delayed, noisy soil value is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Submit a `soil_test`, then poll `get_soil_report` and `get_soil_status` across business days, vary sampling conditions with `scout_field_visit`, and check when the nitrate credit appears in a `fertilise_field` decision. Treat an early credit or a reading unchanged by sampling conditions as a defect. The audit is not about whether the farm is broadly profitable; it is about whether soil value is delayed, noisy and decision-relevant, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Sampling** — does `soil_test` charge the composite cost and record sampling conditions?
2. **Turnaround** — do `soilTestTurnaroundDays` and `addSoilTestBusinessDays` set a delayed availability day?
3. **Availability gate** — does `soilTestResultAvailable` withhold the result until that day?
4. **Noisy reading** — do `interpolateSoilTestIdw` and sampling conditions change the reported value?
5. **Credit timing** — is `soilTestNitrateCredit` applied only after the result is available?
6. **Dating** — does information-date arithmetic make result staleness explicit to the agent?
7. **Decision** — does the credit change a real `fertilise_field` nitrogen rate?
8. **Evidence and settlement** — does the delayed, noisy value reach cash and state, rather than instant ground truth?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a credit is applied before the result is available, or sampling conditions never change the reading. Specifically verify:

- `src/farmbench/engine/soil-test.ts#soilTestTurnaroundDays` — trace its live caller chain; is the turnaround draw bounded and seed-addressed?
- `src/farmbench/engine/soil-test.ts#addSoilTestBusinessDays` — trace its live caller; is availability computed in business days?
- `src/farmbench/engine/soil-test.ts#soilTestResultAvailable` — trace its live caller in `src/farmbench/tools/registry/observe.ts` (`get_soil_report`); does it gate every credit consumer?
- `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw` — find its live callers; do sampling-condition uncertainties feed the raster and reading?
- `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` — its live callers are in `src/farmbench/tools/registry/observe.ts`; is the credit applied to an N decision or only displayed?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_soil_report` and `get_soil_status` must surface a pending/available status and a nitrate credit only after `soilTestResultAvailable`; at `--seed 1`, differing `scout_field_visit` sampling conditions must visibly change the reported reading.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit MRTN recommendation math or lime prescriptions except where a soil-test nitrate credit directly changes them. The lens is whether soil information is delayed, noisy and value-bearing.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
