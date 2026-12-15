# Prompt: The prompt-budget-truncation farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: final prompt-window trimming preserves decision-critical alerts, deadlines and enabling tools**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/providers.md#Session loop` — how the per-round prompt window is discovered, sized, and assembled.
- `lat.md/providers.md#Fidelity and perturbation` — what the view-only boundary must preserve before trimming.
- `lat.md/tools.md#Observations` — which alerts, deadlines, and enabling tools the observation must carry.

From these documents first, understand how the world, the four-phase clock, the relevant prompt/observation contract, and the public tool surface are supposed to work, and what a decision-complete prompt window is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run the season with the deterministic `ScriptedProvider` adapter (cross-check with `MockProvider`), drive a busy late-season day whose prompt overflows the discovered window, and capture the per-run `transcript.json` artifact used by the report and timeline tooling. Compare `window.trimmedSections` and the final prompt text against the untrimmed observation for that day. The audit is not about whether the farm is broadly profitable; it is about whether prompt-budget trimming is live, observable, and lossless for decision-critical content.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Tool exposure** — are the observe and enabling tools registered, routed, and callable from a fixed-seed scripted run?
2. **Window discovery** — trace `discoverObservationChars`; is the chosen budget explicit, model-derived, or a degraded 12k fallback?
3. **Prompt assembly** — confirm `buildDayPrompt` renders alerts, deadlines, and the `Available tools:` line before any trimming.
4. **Overflow detection** — find the busy day where `estimatedChars` exceeds `maxPromptChars`.
5. **Trim steps** — trace each `trimSteps` cut (notices, alerts, transcript, postings, events, yesterday) in order.
6. **Deadline survival** — confirm the only approaching deadline still appears in the final prompt text.
7. **Enabling-tool survival** — confirm the tool named by that deadline (e.g. `activate_work_order`, `repair_machine`) still appears in the text tool line.
8. **Evidence and settlement** — does `transcript.json` show the agent received, and acted on, the deadline/tool, or was it dropped from the prompt?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `buildDayPrompt` trims notices to the last 25 by id, the transcript to the last 5, postings/events to the last 25, and drops yesterday, while `visibleToolNames` caps the text `Available tools:` line at 200 names; the alerts step floors 8 deadline-bearing alerts and the window records dropped deadline ids, but nothing protects the notice slice or the char-level floor cut, so a busy late-season day can still drop the only actionable notice or an unlisted record from the assembled prompt. Specifically verify:

- `src/farmbench/providers/session.ts#discoverObservationChars` — how the budget is chosen and whether a degraded listing silently shrinks the window.
- `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` — oversized reads become a truncated digest/preview; can that hide an alert or deadline?
- `src/farmbench/runner/limits.ts#MAX_TRANSCRIPT_ENTRIES` — oldest transcript entries are spliced; can that remove the only enabling-tool evidence?
- `src/farmbench/providers/prompt.ts#buildDayPrompt` — trace the trim-step order and whether presence of deadlines/alerts/enabling tools is guaranteed after trimming.
- `src/farmbench/providers/scripted.ts#ScriptedProvider`, `src/farmbench/providers/mock.ts#MockProvider` — run `--seed 1` deterministically and capture the `transcript.json` artifact as evidence.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- The final `buildDayPrompt` text must still carry the due-date deadline and its enabling tool name for the busy late-season day, with `window.trimmedSections` reporting exactly what was cut.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where prompt-budget trimming directly changes them. The lens is whether prompt-window truncation preserves decision-critical content and is live, observable, and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
