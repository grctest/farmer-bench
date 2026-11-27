# Prompt: The registry-visibility farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: phase/state gating hides unusable information tools from the provider while the registry still declares them**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/tool-domains.md#Registry groups` — how the registry is grouped and which tools are gated by phase and farm state.
- `lat.md/public-api.md#Tool envelopes` — how tool responses discriminate success from phase-lock failure.
- `lat.md/cli-and-operations.md#Command surface` — the commands that expose the run and its tool discovery.

From these documents first, understand how the world, the four-phase clock, the registry/discovery contract, and the public tool surface are supposed to work, and what consistent tool visibility is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. At each phase, compare the tools the agent is shown (`get_observation`'s `Available tools:` line and native tool schemas) against what the registry declares for that state, and invoke the information tools `get_info_network` and `scout_field_visit` to confirm they return real `ok` envelopes. Treat an advertised-but-uncallable or callable-but-undiscoverable info tool as a defect. The audit is not about whether the farm is broadly profitable; it is about whether discovery and gating stay consistent, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Registry declaration** — does `TOOL_REGISTRY` declare the information tools for all phases?
2. **State gating** — does `availableToolsForState` filter by phase and farm state without hiding callable tools?
3. **Provider view** — does `providerVisibleTools` hide only gated placeholders, not usable info tools?
4. **Discovery** — does the agent's `Available tools:` line and native schemas list exactly the callable tools?
5. **Invocation** — does a listed info tool reach `invokeTool` and return a real `ok` envelope?
6. **Canonical alias** — does `canonicalToolCode` resolve any advertised alias to the canonical tool name?
7. **Phase transition** — when the phase opens, does the tool become both listed and callable without a stale lock?
8. **Evidence and settlement** — does information gathered through a visible info tool change a decision, not just post a notice?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** an advertised info tool is uncallable in the current phase, or a callable tool is absent from discovery. Specifically verify:

- `src/farmbench/tools/registry.ts#availableToolsForState` — trace its live caller in `src/farmbench/runner/dispatcher.ts`; does its gating match what providers are shown?
- `src/farmbench/tools/registry.ts#providerVisibleTools` — find its live callers; does it hide only placeholders, never a usable info tool?
- `src/farmbench/tools/tool-codes.ts#canonicalToolCode` — find its live callers; is it used in the discovery/dispatch path to map advertised names to canonical tools?
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` — info tools such as `get_info_network` are declared here; are they callable in every phase where they are advertised?
- `src/farmbench/runner/dispatcher.ts#invokeTool` — does a tool listed in discovery ever return a phase-lock rejection instead of a real `ok` result?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_observation`'s `Available tools:` line and native schemas must list `get_info_network` and `scout_field_visit` exactly when they are callable, and those tools must return a successful envelope in that same phase; a callable tool missing from discovery is equally a defect.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit every unrelated tech tree except where phase/state gating directly changes information tools. The lens is whether discovery and gating are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/registry-visibility-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
