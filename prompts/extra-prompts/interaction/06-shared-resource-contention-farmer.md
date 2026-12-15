# Prompt: The shared-resource contention farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: contractor bookings across enterprises respect a shared weekly crew-day pool and consistent cancellation penalties**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md#Contractor capacity` — the shared weekly contractor crew-day pool multiple enterprises draw from.
- `lat.md/scheduler.md#Capacity` — how shared capacity is computed and bound to dispatch slots.
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` — how contractor commitments and penalties are enforced across enterprises.

From these documents first, understand how the world, the four-phase clock, the contractor-capacity contract and the public tool surface are supposed to work, and what a shared, non-oversubscribed crew-day pool with consistent cancellation penalties is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Book contractor work for two different enterprises in the same week through the contractor tools, then repeat bookings across that week and a later one under a fixed-seed `--seed 1` dispatcher probe, reconciling booked crew days against the shared pool and checking that a cancelled booking forfeits the same penalty regardless of enterprise. The audit is not about whether the farm is broadly profitable; it is about whether the shared crew-day pool is genuinely bounded and penalties consistent.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the shared crew-day pool, booked share, weekly quote and enabling booking tools before the agent reserves capacity?
2. **Pool baseline** — trace `contractorPoolCrewDays`; does it reflect the true currently available shared pool for the week?
3. **Context feed** — trace `contractorContext`; does it accumulate prior bookings' drawdown and hand it to `bookContractor`?
4. **First booking** — does `bookContractor` commit a reservation and deduct crew days from the shared pool?
5. **Repeated bookings** — book the same week again; are additional bookings bounded by the remaining pool rather than oversubscribing it?
6. **Cross-week booking** — book a later week; confirm each week's pool is tracked independently with no stale availability freeing committed days.
7. **Cancellation consistency** — cancel a booking from each enterprise; is the same penalty rate applied to both?
8. **Evidence and settlement** — does the fixed-seed probe show bookings bounded by the pool and penalties consistent at settlement, or is exclusivity cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `bookContractor` is a pure function fed accumulated drawdown by `contractorContext`, so the audit is whether repeated bookings in one week are actually bounded and whether cancellation penalties stay consistent across enterprises — not a stale availability pointer. Specifically verify:

- `src/farmbench/engine/contractor-capacity.ts#bookContractor` — find its live caller chain; does it reject or shrink bookings that would exceed the remaining pool?
- `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` — is this the authoritative available pool, and does it reflect prior bookings' drawdown each week?
- `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext` — does it accumulate bookings and feed the drawdown into `bookContractor` on the live tool path?
- `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents` and `#CONTRACTOR_CANCELLATION_PCT` — is one penalty rule applied uniformly to all enterprises?
- For every helper the docs name, find its live callers: a published function with no `live caller` is a defect to record.
- Observation check: does the agent's status view surface the shared pool, per-week booked share and cancellation penalty, plus the contractor booking tool, before it commits capacity?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Use field-coverage docs only as background, never as evidence of crew days; do not audit unrelated tech trees except where contractor contention directly changes them. The lens is whether shared crew-day bounds and cancellation penalties are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/shared-resource-contention-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
