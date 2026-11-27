# Prompt: The hidden-pressure-threshold farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: hidden wildlife/pest pressure stays unpublished while noisy sightings and economic thresholds still drive real treatments**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/precision-agronomy.md#Pest pressure` — degree days and economic thresholds feed treatment decisions.
- `lat.md/precision-agronomy.md#Vertebrate pests` — seeded hidden pressure with noisy sightings and controls.
- `lat.md/design-decisions.md#Determinism first` — every stochastic path is seed-addressed through isolated streams.

From these documents first, understand how the world, the four-phase clock, the pressure/threshold contract, and the public tool surface are supposed to work, and what private-yet-actionable pressure is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Scout with `scout_wildlife` and `scout_field`, read `get_wildlife_status` and `get_scouting_history`, then treat with `spray_field` or `install_wildlife_control`. Confirm the sightings are noisy and never publish the hidden draw, while economic-threshold decisions still change real work orders. The audit is not about whether the farm is broadly profitable; it is about whether hidden pressure is private yet decision-relevant, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Stream isolation** — does `RNG_STREAMS` isolate the `wildlife` draw by seed, day and field?
2. **Hidden pressure** — does `wildlifePressure` draw per-species pressure that never leaves the engine?
3. **Noisy sightings** — does `wildlifeObservation` add bounded noise without publishing the hidden draw?
4. **Economic threshold** — does `economicThresholdPressure` actually feed a treatment decision?
5. **Treatment** — do `spray_field` and `install_wildlife_control` mutate state and charge the ledger?
6. **Leak check** — does any tool, alert or notice expose the raw hidden draw?
7. **Determinism** — does `--seed 1` reproduce the same pressure and treatment decisions?
8. **Evidence and settlement** — does threshold-driven treatment change yield and cash, not just a notice?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** an observation exposes the hidden draw, or a threshold/economic decision never reads the pressure. Specifically verify:

- `src/farmbench/engine/wildlife.ts#wildlifePressure` — trace its live callers; confirm no observation or alert returns the raw hidden draw.
- `src/farmbench/engine/wildlife.ts#wildlifeObservation` — trace its live caller; noise is bounded and hidden truth is omitted.
- `src/farmbench/engine/pests.ts#economicThresholdPressure` — find its live callers; is it consulted by a spray/treatment decision or only published?
- `src/farmbench/core/rng.ts#RNG_STREAMS` — confirm the `wildlife` stream is isolated and seed-addressed under `--seed 1`.
- `src/farmbench/tools/registry/wildlife.ts#scout_wildlife` and `#get_wildlife_status` — do these publish only noisy sightings and alerts?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_wildlife_status` and `get_scouting_history` must show noisy sightings and the treatment recommendation only — never the hidden `wildlife` draw — while `spray_field`/`install_wildlife_control` work orders visibly reflect `economicThresholdPressure`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit beneficial insects, disease models, or landlord complaints except where hidden pressure directly changes them. The lens is whether private pressure still drives live treatments.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
