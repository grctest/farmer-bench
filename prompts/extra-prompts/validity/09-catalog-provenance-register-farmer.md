# Prompt: The catalog-provenance-register farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: unsourced or untagged constants cannot reach a published run**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/catalog-domains.md#Registers and realism data` — how source and provisional registers tag realism constants.
- `lat.md/provenance-integrity.md#Canonical hashing` — how a catalog bundle's hash binds its tagged constants to a run.

From these documents first, understand how the world, the four-phase clock, the relevant catalog contract, and the public tool surface are supposed to work, and what register enforcement is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Build and load a catalog bundle for a fixed-seed season, then try to introduce an untagged price constant and see whether the registers or the bundle hash block publication. You do not hand-edit source tags or fabricate provenance. The audit is not about whether the farm is broadly profitable; it is about whether constant sourcing and tagging is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the registers and hashing docs; does the agent see which constants require a source or provisional tag?
2. **Bundle build** — from a `--seed 1` season, is a catalog bundle built with a canonical hash?
3. **Source register check** — trace asserting the source register; does it reject untagged constants?
4. **Provisional register check** — trace asserting provisional coverage; are provisional constants fully enumerated?
5. **Hash binding** — does the catalog bundle hash actually bind the tagged constants used by the run?
6. **Untagged probe** — inject an untagged price constant; is it blocked from reaching the run or published run?
7. **Publication attempt** — publish with the untagged constant through the public tool surface; is it rejected?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that registers gate constants, or are they advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** registers may be advisory while price constants remain untagged. Specifically verify:

- `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` — is the register consulted on load, not just declared?
- `src/farmbench/catalog/source-register.ts#assertSourceRegister` — find its live callers; does it fail on an unsourced constant?
- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` — are provisional constants enumerated and checked?
- `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage` — does it fail on incomplete provisional coverage?
- `src/farmbench/catalog/loader.ts#hashCatalogBundle` — does the hash include the tagged constants actually used?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where constant provenance directly changes them. The lens is whether constant sourcing and tagging is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/catalog-provenance-register/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
