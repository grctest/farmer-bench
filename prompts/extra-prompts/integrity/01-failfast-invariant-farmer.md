# Prompt: The fail-fast invariant farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: every mutation boundary funnels through the fail-fast invariant hub**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/invariants.md#Invariant hub` — the single fail-fast gate every state mutation is supposed to funnel through.
- `lat.md/state-model.md#Canonical envelopes` — how state is wrapped into canonical envelopes at each mutation boundary.
- `lat.md/error-model.md` — how invariant failures are surfaced and whether they block cessation of an invalid commit.
- `lat.md/engine-support.md` — the tick and commit plumbing that surrounds the hub.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what funneling every mutation through the fail-fast invariant hub is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent issues work orders and sales through tools, drives the Night tick, and reloads persisted state, treating each as a mutation boundary that must be checked. It does not reach into internals or hand-edit state files. The audit is not about whether the farm is broadly profitable; it is about whether every mutation path is live, observable and correctly gated by the invariant hub.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the state and enabling tools before any mutation is attempted?
2. **Tool commit boundary** — does each mutating tool commit through a path that invokes the hub, and does the agent observe rejection on invalid input?
3. **Night tick boundary** — does the multi-phase Night settlement drive a hub check after its batched mutations?
4. **Canonical envelope construction** — trace `toCanonical` and `parseCanonicalEnvelope` to confirm envelopes are built and validated at boundaries.
5. **Persisted read boundary** — does a reloaded snapshot get checked before the agent can act on it?
6. **Delegated validators** — check whether domain validators are actually invoked on every tick, tool commit and persisted read, not only on a subset.
7. **Fail-fast enforcement** — confirm a violated invariant aborts the commit and produces an observable error rather than a logged notice.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the hub gates every mutation, or is the hub cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** delegated domain validators may not run on every tick, tool commit and persisted read, leaving the hub advisory on some mutation boundaries. Specifically verify:

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — find its live callers; is it invoked on every mutation boundary or only a subset?
- `src/farmbench/engine/state/canonical.ts#toCanonical` — is it the single authoritative envelope constructor used at commit and read?
- `src/farmbench/engine/state/canonical.ts#parseCanonicalEnvelope` — does reloaded state actually pass through this validator?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the mutation-funnel lens directly changes them. The lens is whether the fail-fast invariant hub is live, observable and correctly enforced at every boundary.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/failfast-invariant-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
