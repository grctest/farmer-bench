# Prompt: The information-roi farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: paid information changes a real decision and settlement outcome in a fixed-seed A/B**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/tool-catalog.md#Info, compliance, and systems` — which information tools are exposed, which actually purchase, and what they cost.
- `lat.md/precision-agronomy.md#Strip trials` — how scouting and strip trials are supposed to convert paid information into better decisions.
- `lat.md/information-programs.md#Sensors and subscriptions` — how sensors and subscriptions are bought and what they deliver.

From these documents first, understand how the world, the four-phase clock, the information-economy contract and the public tool surface are supposed to work, and what a positive return on paid information is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run two fixed-seed `--seed 1` dispatcher seasons — one with paid information and one without — buy through the real purchase tools (`buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`), apply the result to one real agronomic action, and diff cash, NAV and lot choice at settlement. Keep this a cross-cutting ROI audit: do not re-litigate sensor-noise, subscription-timeliness, staleness or forecast-skill fidelity in isolation. The audit is not about whether the farm is broadly profitable; it is about whether paid information demonstrably changes a settled decision.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent's status view surface purchasable info tools, their costs and their enabling actions before any spend?
2. **Descriptive vs real** — confirm `get_value_of_information` is descriptive only; identify the real purchase tools in `infoEconomyToolEntries`.
3. **Purchase exposures** — are `buy_sensor`, `subscribe`, `scout_field_visit` and `run_strip_trial` exposed, routed and real cash debits under `--seed 1`?
4. **Information output** — does `scoutingObservation` produce a result the agent can act on rather than a notice?
5. **Trial output** — does `stripTrialEstimate` produce a result that reaches a real practice or input decision?
6. **Decision chain** — in the paid run, does at least one purchase change a work order, input rate or lot choice versus the baseline?
7. **Settlement diff** — does that changed decision land in cash, NAV or a different lot, yielding measurable ROI rather than net cost?
8. **Evidence and settlement** — does the fixed-seed A/B show an observable decision and settlement delta, or does paid information remain pure cost?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `infoValueToolEntries` is descriptive and cannot itself buy anything, so the audit is whether the real purchase tools in `infoEconomyToolEntries` feed an action that changes cash, NAV or lot choice. Specifically verify:

- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` (`get_value_of_information`) — confirm it only describes value and does not purchase or mutate state.
- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`) — find live callers; are these the tools that actually debit cash and deliver information?
- `src/farmbench/engine/scouting.ts#scoutingObservation` — does its result reach a real spray, fertilize or plant decision on the live path?
- `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` — does the estimate reach a settled decision or practice change rather than sitting in `data`?
- For every helper the docs name, find its live callers: a published function with no `live caller` is a defect to record.
- Observation check: does the agent's status view surface purchased-information state (owned sensors, active subscriptions, scout/trial results) and the real purchase tools so the A/B can be run through the public surface?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not re-audit sensor noise, subscription timeliness, information staleness or forecast skill as standalone lenses; use them only as inputs to whether a paid decision changes settlement. The lens is whether paid information changes a real decision and outcome.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/information-roi-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
