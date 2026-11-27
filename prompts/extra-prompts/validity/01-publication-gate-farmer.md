# Prompt: The publication-gate farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: V1-V9 validity gates actually gate publication**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity.md#Publication gates` — how the V1-V9 gate set is defined and what must pass before a release is publishable.
- `lat.md/validity.md#Independent verifiers` — which checks require a genuine independent verifier result instead of self-attestation.
- `lat.md/validity-evidence.md#Baselines` — the baseline evidence the publication gates consume.

From these documents first, understand how the world, the four-phase clock, the relevant validity contract, and the public tool surface are supposed to work, and what V1-V9 publication gating is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a fixed-seed season, assemble the validity evidence, invoke the release tooling, and then deliberately omit or null an independent verifier result to see whether publication is actually blocked. You do not hand-author a passing report or fabricate verifier output. The audit is not about whether the farm is broadly profitable; it is about whether V1-V9 publication gating is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the validity docs; does the agent see which V1-V9 gate IDs exist and which require an independent verifier?
2. **Evidence assembly** — does a `--seed 1` season produce the artifacts the gates consume, or are they supplied by hand?
3. **Verifier wiring** — are independent verifiers actually constructed and injected into the release path, or left null?
4. **Gate evaluation** — trace evaluation over all V1-V9 gate IDs; is every id exercised, not just a subset?
5. **Fail-closed probe** — with a null verifier result, does the gate fail closed or silently pass?
6. **Release report** — trace the aggregate release report; is publication denied when any required verifier is absent?
7. **Publication attempt** — try to publish with a missing verifier through the public tool surface; is the artifact actually withheld?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that publication is gated, or is the gate cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `validityReleaseReport` evaluates without verifiers, so a null verifier result may not fail closed. Specifically verify:

- `src/farmbench/validity/gates.ts#ValidityGateId` — is the V1-V9 enumeration complete and actually iterated?
- `src/farmbench/validity/gates.ts#evaluateValidityGates` — find its live callers; does every gate run on publication?
- `src/farmbench/validity/gates.ts#validityReleaseReport` — does it evaluate verifier-backed gates with real verifiers, or with none?
- `src/farmbench/validity/gates.ts#ValidityVerifiers` — how are verifiers supplied, and are nulls rejected?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where V1-V9 publication gating directly changes them. The lens is whether V1-V9 publication gating is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/publication-gate/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
