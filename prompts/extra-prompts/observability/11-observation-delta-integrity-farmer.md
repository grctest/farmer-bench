# Prompt: The observation-delta-integrity farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: observationDelta reports only real notice/work-order/cash changes that reconcile to buildObservation**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/tools.md#Observations` — what the observation projects and how notice/work-order counts and NAV reach the agent.
- `lat.md/runner-internals.md#Observation and result caching` — how the view is built, cached, and reused across phases.
- `lat.md/finance.md#Night settlement` — which cash, debt, and NAV movements settlement actually produces.

From these documents first, understand how the world, the four-phase clock, the relevant observation and settlement contracts, and the public tool surface are supposed to work, and what a truthful change summary is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. With a fixed-seed `--seed 1` probe, call `get_observation` through the dispatcher before and after a cash-and-notice-producing action, then feed both observations to `observationDelta` offline and reconcile every count and currency delta against the `changes` sets. The audit is not about whether the farm is broadly profitable; it is about whether delta integrity is live, observable, and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Tool exposure** — is `get_observation` registered, routed by the dispatcher, and callable from a fixed-seed run?
2. **Baseline view** — capture the before observation; confirm notice/work-order counts, cash, debt, and NAV are present.
3. **State mutation** — perform one tool action that produces a notice, a work-order change, and a cash movement.
4. **After view** — capture the after observation from the same day/phase so delta mode is selected, not a full view.
5. **Count reconciliation** — does `noticeCountDelta`/`workOrderCountDelta` match the added/removed ids in `changes`?
6. **Currency reconciliation** — does `financeDelta` equal the before/after `buildObservation` finance fields exactly?
7. **No-change case** — does an unchanged observation yield no deltas, and a new day yield the full view?
8. **Evidence and settlement** — does the probe show only real movements reaching the agent's view, or is the delta cosmetic/unwired?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `observationDelta` is live only through the dispatcher's `get_observation` delta path (`src/farmbench/runner/dispatcher-transcript.ts`), `mode` is not in the published `get_observation` schema, and its deltas derive from a capped notice list and full counts that can disagree, so a phantom delta or a suppressed real change can make an agent act on stale or invented state. Specifically verify:

- `src/farmbench/engine/observe.ts#observationDelta` — find its live callers (the dispatcher delta path is one); a published helper reached only from tests is a defect.
- `src/farmbench/engine/observe.ts#ObservationDelta` — does every emitted field reconcile with the full `Observation` contract?
- `src/farmbench/engine/observe.ts#noticeCountDelta` — derived from full `state.notices.length` while `changes.notices` comes from the last-100 slice.
- `src/farmbench/engine/observe.ts#financeDelta` — check whether an absent NAV on one side is indistinguishable from an unchanged NAV, and whether a cash delta can appear with no posting evidence.
- `src/farmbench/engine/observe.ts#buildObservation` — confirm the cap/count asymmetry the delta must reconcile.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- The agent must see `noticeCountDelta`, `workOrderCountDelta` and `financeDelta` in `get_observation` that reconcile to the visible `changes` sets, so a suppressed work-order/notice change or an invented cash/NAV movement can never drive an action.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where delta integrity directly changes them. The lens is whether observation-delta reporting is live, observable, and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/observation-delta-integrity/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
