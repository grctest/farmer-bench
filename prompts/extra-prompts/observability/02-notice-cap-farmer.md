# Prompt: The notice-cap farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: notice truncation and id-sort semantics keep the agent's view stable and honest**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/core-primitives.md#Identifiers` — how notice identifiers are formed and what uniqueness is promised.
- `lat.md/tools.md#Observations` — how notices reach the agent and what the reported count and cap mean.
- `lat.md/runner-internals.md#Observation and result caching` — how the observation is built and cached across phases.

From these documents first, understand how the world, the four-phase clock, the relevant observation contract, and the public tool surface are supposed to work, and what stable, honest notice reporting is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. With a fixed-seed `--seed 1` probe, provoke a notice burst through tool calls and read the observation's `noticeCount` beside the visible notice list, then check whether the last-100 id-sorted slice dropped a notice that carried an enabling tool. Notices have no severity field, so do not assume critical notices are prioritized; the reported count is the total, so do not claim it understates drops. The audit is not about whether the farm is broadly profitable; it is about whether notice capping, sorting and counting are live, observable and honest.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Tool exposure** — is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?
2. **Notice production** — find the systems that emit notices and how `uniqueNoticeId` marks each event.
3. **Cap mechanics** — confirm the feed is a last-100 slice and a burst can push a late notice out of it.
4. **Id-sort semantics** — confirm the truncated slice is sorted by id so the agent's view is stable across phases.
5. **Count integrity** — confirm `noticeCount` reports the total while the returned list is truncated, without claiming an undercount.
6. **Enabling-tool loss** — check whether a dropped notice may be the one carrying an enabling tool, since notices have no severity field.
7. **Dedup** — check that distinct events do not collide into one id or fan out into misleading duplicates.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that truncation and sorting stay honest, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `noticeCount` reports the merged total (`state.notices.length` plus synthetic cold-exposure notices) while the view keeps a bounded actionable-first selection (pond notices protected) of at most `MAX_OBSERVED_NOTICES`, sorted by id, so once actionable notices exceed the cap a dropped notice may be the one with an enabling tool and there is no severity field to prioritize which notices survive; `noticesDropped` and `actionableNotices` publish the gap, but the provider prompt re-trims the list to the last 25 id-sorted entries without recomputing them. Specifically verify:

- `src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES` — is the cap exactly 100, applied as a last-N slice of the notices?
- `src/farmbench/engine/observe.ts#buildObservation` — where notices are sliced, id-sorted, counted and given an enablingTool; confirm notices carry no severity field.
- `src/farmbench/core/ids.ts#uniqueNoticeId` — what goes into the id, and can distinct events collide or one event fan out into duplicates?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Does the observation expose `noticeCount` alongside the truncated, id-sorted notice list (with an enablingTool per notice) so the gap between total and visible stays honest to the agent?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where notice truncation and id sorting directly change them. The lens is whether notice truncation, sorting and counting are live, observable and honest.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/notice-cap/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
