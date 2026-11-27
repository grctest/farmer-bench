# Prompt: The safe-integer quantity farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: every inventory quantity and money field stays a non-negative safe integer**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/core-primitives.md#Money and rounding` — how money and quantities are represented, rounded and constrained to safe integers.
- `lat.md/invariants.md#Invariant hub` — the fail-fast check that is supposed to reject fractional, negative or unsafe values.
- `lat.md/finance.md` — money fields that must remain safe non-negative integers after postings.
- `lat.md/engine-support.md` — unit-conversion helpers that touch inventory quantities.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what the safe-integer invariant is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys and sells lots in kilograms, tonnes and hundredweight, converts between units, and applies per-acre rates that must round to whole units, probing that no stored quantity or money field turns fractional, negative or unsafe. It does not hand-edit inventory or patch money values. The audit is not about whether the farm is broadly profitable; it is about whether the safe-integer invariant is live, observable and correctly enforced.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface quantities and money fields with their units before any conversion?
2. **Unit conversion** — trace t/cwt and kilogram conversions to confirm results are rounded to whole units before storage.
3. **Rate application** — do per-acre application rates produce non-negative integer quantities after rounding?
4. **Money postings** — do all cash and price fields remain non-negative safe integers after each posting?
5. **Guard invocation** — confirm `assertSafeInteger` is the live guard used before values are stored.
6. **Hub assertion** — confirm `assertStateInvariants` checks every quantity and money field on each commit.
7. **Long-season accumulation** — does a fixed-seed year of accumulated conversions avoid fractional or unsafe values?
8. **Evidence and settlement** — does a fixed-seed 365-day year show invariants holding, or are fractional-kg lots and t/cwt conversions recorded breaking it?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** fractional-kg lots and t/cwt conversions were recorded breaking the invariant, so the safe-integer guard may not cover every conversion path. Specifically verify:

- `src/farmbench/core/money.ts#assertSafeInteger` — find its live callers; is it invoked on every quantity and money write, or only some?
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — does the hub scan all inventory quantities and money fields?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Search for conversion paths that store raw floating-point results without rounding, and record them as violations.
- Confirm negative quantities cannot be produced by over-application or over-sale and stored unchecked.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the safe-integer lens directly changes them. The lens is whether the safe-integer invariant is live, observable and correctly enforced.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/safe-integer-quantity-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
