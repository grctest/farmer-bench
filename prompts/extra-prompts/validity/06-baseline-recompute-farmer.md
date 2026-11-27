# Prompt: The baseline-recompute farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: baselines are re-run from committed seeds, not trusted as supplied evidence**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity-evidence.md#Baselines` — how a baseline is defined, what committed seed produces it, and what evidence the release gate requires.

From these documents first, understand how the world, the four-phase clock, the relevant validity contract, and the public tool surface are supposed to work, and what independent baseline recomputation is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Re-run the baseline from a committed seed, then try to publish using a supplied NAV and finalHash that disagree with the recomputed run. You do not trust caller-supplied figures and you do not fabricate hashes. The audit is not about whether the farm is broadly profitable; it is about whether baseline recomputation is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the baselines doc; does the agent see which committed seed defines each baseline?
2. **Input parse** — trace parsing the baseline gate input; are NAV and finalHash treated as claims to verify?
3. **Committed-seed rerun** — does a `--seed 1` rerun actually reproduce the baseline run?
4. **Hash check** — is the recomputed finalHash compared to the supplied finalHash, with mismatch detected?
5. **NAV check** — is the recomputed NAV compared to the supplied NAV, with mismatch detected?
6. **Trust probe** — supply a favorable NAV/finalHash with no rerun artifact; are they accepted as truth?
7. **Release decision** — trace the recomputed-baseline release gate; does it fail closed on an unverified claim?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that baselines were recomputed, or is the supplied evidence authoritative?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** supplied NAV/finalHash may be treated as truth instead of verified. Specifically verify:

- `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` — find its live callers; does it rerun from a committed seed?
- `src/farmbench/validity/baselines.ts#parseBaselineGateInput` — are supplied NAV/finalHash parsed as claims, not authorities?
- `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate` — does this path verify or simply accept supplied values?
- Confirm a mismatched supplied NAV/finalHash actually blocks a release.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where baseline recomputation directly changes them. The lens is whether baseline recomputation is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/baseline-recompute/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
