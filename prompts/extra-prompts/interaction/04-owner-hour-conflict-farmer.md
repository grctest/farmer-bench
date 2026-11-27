# Prompt: The owner-hour conflict farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: off-farm work is bounded by the owner's available hours and injury state rather than stacking free time**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md#Ancillary income` — how off-farm wages and custom work are priced, bounded and settled.
- `lat.md/community-welfare.md#Owner work capacity` — the owner's finite hours and how they cap work.
- `lat.md/community-welfare.md#Owner wellbeing` — how injury and illness change the owner's availability.

From these documents first, understand how the world, the four-phase clock, the owner-capacity contract and the public tool surface are supposed to work, and what bounding off-farm work by owner hours and injury is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Book off-farm work through `record_ancillary_income` while the owner is healthy, then induce an owner injury/illness and retry the same booking under a fixed-seed `--seed 1` dispatcher probe, checking whether available hours drop to zero, wages stop and the call is refused with `CAPACITY_EXCEEDED`. The audit is not about whether the farm is broadly profitable; it is about whether owner hours and injury state genuinely bound off-farm work and its settlement.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the owner's available hours, injury/illness status and the `record_ancillary_income` tool before booking?
2. **Healthy baseline** — under `--seed 1`, record off-farm work and confirm `offFarmWageCents` posts real cash, not a displayed figure.
3. **Hour conflict** — trace `ownerHourConflict`; does a request beyond the owner's available hours get refused rather than silently accepted?
4. **Injury state** — trace `isOwnerUnavailable`; does an owner-injury seam or `ill` lifecycle status mark the owner unavailable?
5. **Zero hours** — confirm that unavailability collapses available hours to zero so any off-farm request conflicts.
6. **Zero wage** — confirm an unavailable owner earns nothing from `offFarmWageCents` even if hours are supplied.
7. **Refusal code** — confirm `record_ancillary_income` returns `CAPACITY_EXCEEDED` and posts no cash when the owner is unavailable.
8. **Evidence and settlement** — does the healthy-versus-injured fixed-seed probe show a real hour/wage/refusal delta at settlement, or is the bound cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `ownerHourConflict` is a boolean against a flat 12-hour constant, so the real cross-domain link to test is owner injury collapsing available hours to zero, zeroing the wage and forcing a `CAPACITY_EXCEEDED` refusal — not a chore-pool shortage. Specifically verify:

- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` — find its live caller chain; is the boolean actually applied when off-farm hours are accepted?
- `src/farmbench/engine/ancillary-income.ts#offFarmWageCents` — does an unavailable owner earn zero, and does the value settle as real cash on the live path?
- `src/farmbench/tools/registry/finance.ts` (`record_ancillary_income`) — does it derive available hours from owner injury and return `CAPACITY_EXCEEDED` with no ledger posting when conflicted?
- `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable` — find its live callers; does the injury seam or `ill` status reach the ancillary-income path?
- For every helper the docs name, find its live callers: a published function with no `live caller` is a defect to record.
- Observation check: does the agent's status view surface owner injury/illness, available hours and the `record_ancillary_income` tool before it commits off-farm work?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not reframe this as a shared chore pool or audit unrelated tech trees except where owner hours or injury directly change off-farm work and settlement. The lens is whether owner-hour and injury bounds are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/owner-hour-conflict-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
