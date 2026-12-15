# Prompt: The readiness-blind-spot farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: crew and herd readiness name the exact due chore and enabling tool**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/community-welfare.md#Animal care` — how animal care due dates and neglect are defined.
- `lat.md/tools.md#Observations` — how readiness and care state reach the agent.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what actionable readiness is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Each phase, read crew and herd readiness and confirm it names the exact chore that is due, the day it is due, and the tool or capability needed to satisfy it, including alternatives when a capability is blocked. Do not treat a generic "busy" or "neglected" flag as sufficient. The audit is not about whether the farm is broadly profitable; it is about whether readiness is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Tool exposure** — is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?
2. **Care status source** — trace `careStatus` to see how due days and neglect are computed for the herd.
3. **Readiness in observation** — does the `Observation` carry the due chore, the due day and any blocked capability?
4. **Alternative paths** — when a capability is blocked, does readiness name a usable alternative tool rather than a dead end?
5. **Crew readiness** — does crew readiness mirror the herd detail, or is it only a coarse summary?
6. **Action** — can the named tool actually resolve the due chore and settle it in state?
7. **Feedback** — after the chore, does readiness update so the agent can confirm resolution?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that readiness drives correct chores, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the readiness row carries due reasons, an aggregate due day, the enabling tool and blocked-capability alternatives, but its reason codes are not the care-task ids `husbandry_task` accepts (`pen_cleaning_due`, `feed_reserve_empty`, `water_reserve_empty` and `inspection` versus `CARE_TASKS` `pen_cleaning`/`feed`/`water`/`inspect`) and every reason collapses into one minimum due day, so the agent is told a chore is due but the id it has is rejected and it cannot tell which reason is due when. Specifically verify:

- `src/farmbench/engine/care.ts#careStatus` — check what due-day and neglect detail it computes and whether it reaches observation.
- `src/farmbench/engine/observe.ts#Observation` — list readiness fields and whether they name the exact chore, due day and enabling tool.
- For every helper the docs name, find its live caller: a published function with no live caller is a defect to record.
- Confirm a blocked capability surfaces an alternative, and that a due day is present and actionable.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where readiness directly changes them. The lens is whether readiness detail is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/readiness-blind-spot-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
