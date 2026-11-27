# Prompt: The locks-deadlines-dryrun farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: phase locks, deadline visibility and dry-run previews protect the agent**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/error-model.md#Tool result codes` — the codes a locked or blocked tool returns, including lock metadata.
- `lat.md/tool-domains.md#Dry run` — how dry-run previews are requested and bounded.
- `lat.md/tools.md#Observations` — what deadline and lock state is surfaced to the agent.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what lock/deadline/dry-run protections are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent triggers repeated tool failures to reach the three-strike lock, checks that the refusal names the phase when it unlocks, and reads deadlines from observations. It previews actions with a dry run and verifies the preview leaves live state untouched. The audit is not about whether the farm is broadly profitable; it is about whether locks, deadlines and dry-run previews are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observations surface deadlines and any active three-strike locks before the agent acts?
2. **Tool invocation** — does `invokeTool` return documented result codes for a blocked or locked call?
3. **Lock metadata** — does a locked tool report `lockedUntilPhase` so the agent knows when to retry?
4. **Dry-run support** — does `toolAcceptsDryRun` gate which tools can be previewed?
5. **Dry-run wrapper** — does `withDryRun` guarantee no live-state mutation during a preview?
6. **Dry-run invoke** — does `invokeDryRun` return a faithful preview without side effects?
7. **Observation rebuild** — does `buildObservation` reflect deadline/lock state after each call?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the protections hold, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** three-strike locks may not report `lockedUntilPhase`, or a dry run may mutate live state. Specifically verify:

- `src/farmbench/runner/dispatcher.ts#invokeTool` — find its live callers and confirm lock codes carry `lockedUntilPhase`.
- `src/farmbench/tools/dry-run.ts#invokeDryRun`, `src/farmbench/tools/dry-run.ts#withDryRun` — confirm previews never write live state.
- `src/farmbench/tools/registry.ts#toolAcceptsDryRun` — confirm only genuinely safe tools are flagged dry-runnable.
- `src/farmbench/engine/observe.ts#buildObservation` — confirm deadline and lock fields reach the agent.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient or market tech trees except where locks, deadlines or dry runs directly change them. The lens is whether lock, deadline and dry-run protections are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/locks-deadlines-dryrun-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
