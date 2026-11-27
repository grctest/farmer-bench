# Prompt: The zone-commit farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: per-zone effects compose exactly once into the whole-field multiplier**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Coverage encoding and zone commits` — how a zone completion folds into the field result.
- `lat.md/engine-support.md#Zone commits and spatial health` — the spatial-health effect of zone commits.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what exactly-once zone composition is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent completes zones of a field work order, watches the whole-field multiplier after each commit, and retries a completion to test idempotency. It looks for double-stamped idempotency or partially applied coverage. The audit is not about whether the farm is broadly profitable; it is about whether zone composition is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see zone coverage and the current field multiplier before committing?
2. **Zone factor** — does `zoneFactor` reflect the real per-zone effect on the multiplier?
3. **Completion** — does `applyZoneCompletion` fold exactly one zone into the field result?
4. **Idempotency** — is a repeated completion of the same zone a no-op?
5. **Partial coverage** — is a zone commit refused until its coverage is fully applied?
6. **Composition** — does the whole-field multiplier equal the documented composition of all zone factors?
7. **Spatial health** — does the committed zone change spatial health as documented, once only?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that composition holds, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a completion may stamp idempotency twice or leave coverage partially applied. Specifically verify:

- `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor` — find its live callers and confirm it feeds the field multiplier.
- `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` — confirm the idempotency stamp is set exactly once and coverage is atomic.
- Trace the retry path to confirm a second commit cannot double-apply the zone factor.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient or market tech trees except where zone commits directly change them. The lens is whether exactly-once zone composition is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/zone-commit-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
