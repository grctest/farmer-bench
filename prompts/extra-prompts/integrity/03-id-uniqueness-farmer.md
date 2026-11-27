# Prompt: The id-uniqueness farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: uniqueness across the twelve id collections plus machine/operator ids holds even after sell/re-buy pivots that reuse array lengths**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/core-primitives.md#Identifiers` — the id scheme across the twelve collections and the uniqueness promise for notices and other entities.
- `lat.md/invariants.md#Invariant hub` — the fail-fast check that is supposed to reject duplicate ids on each validated tick.
- `lat.md/state-seams.md#Catalog references` — how catalog references bind to ids and what a sell/re-buy pivot does to them.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what collision-free id generation is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Drive a fixed-seed season that sells livestock and machines and then re-buys them, so array lengths shrink and grow, and use a harness that snapshots the id sets at each validated tick and calls `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. Probe specifically for recycled ids appearing after the pivot, distinct from the already-fixed same-tick notice-base collision. The audit is not about whether the farm is broadly profitable; it is about whether cross-collection id uniqueness is live, observable and enforced.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — from the docs, enumerate the twelve id collections plus machine and operator ids and the uniqueness promise for each.
2. **Baseline snapshot** — at the start of a `--seed 1` season, snapshot every id set through the harness.
3. **Sell pivot** — sell livestock and machines so collections shrink and ids are freed.
4. **Re-buy pivot** — re-buy livestock and machines so array lengths are reused and new ids are minted.
5. **Notice path** — confirm each notice still mints a fresh id through `uniqueNoticeId` after the pivot.
6. **Cross-collection check** — compare all twelve collections plus machine/operator ids for collisions after re-buy.
7. **Per-tick invariant** — call `assertStateInvariants` at each validated tick and record any duplicate-id failure.
8. **Evidence and settlement** — does a fixed-seed 365-day year with a sell/re-buy pivot show no collisions, or are recycled ids recorded at settlement?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** V3 recorded `array.length + 1` id collisions after sell/re-buy pivots; current dedup handles same-tick notice bases but not necessarily recycled ids across a pivot. Specifically verify:

- `src/farmbench/core/ids.ts#uniqueNoticeId` — find its live callers; does its dedup cover recycled ids across a pivot, or only same-tick notice bases?
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — does the hub check uniqueness across all twelve collections plus machine/operator ids at each validated tick?
- Search for id minting derived from `array.length + 1` and record any id recycled by a sell/re-buy pivot.
- Confirm a removed-then-re-added entity cannot inherit an id still referenced by another catalog reference.
- Keep this distinct from the already-fixed same-tick duplicate-notice crash: the probe targets cross-pivot recycled ids, not same-tick notice bases.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Does a duplicate-id violation surface as a fail-fast invariant error in the agent's tool result or observation at the validated tick, or is it swallowed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the id-uniqueness lens directly changes them. The lens is whether collision-free ids across a pivot are live, observable and correctly enforced.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/id-uniqueness/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
