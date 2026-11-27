# Prompt: The haul booking queue farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: five-thousand-bushel daily slots, freight and queue wait, with missed windows hitting standing**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — how buyer bids and report days interact with delivery timing.
- `lat.md/marketing-channels.md` — elevator delivery windows, freight and queue behaviour.
- `lat.md/machinery-labor.md` — trucking capacity, loads and the labour of hauling.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a hauled-and-booked sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this slot-constrained grain farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent checks remaining daily slots, ranks destinations by freight and wait, books a delivery, hauls the load and verifies that queue wait and any missed window changed standing and buyer terms. It deliberately overbooks one day to confirm the cap rejects the excess. It does not contract forwards or sell through direct channels. The audit is not about whether the farm is broadly profitable; it is about whether hauled-grain value is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and market reads expose slot availability, queue depth and freight before booking?
2. **Daily cap** — is `ELEVATOR_DAILY_BU_CAP` enforced by both `schedule_delivery` and `haul_load`, rejecting overbooking?
3. **Destination ranking** — does `rankHaulDestinations` have a live caller and actually change the chosen buyer?
4. **Queue** — does `elevatorQueueThroughput` produce a real wait that delays settlement?
5. **Booking** — do `schedule_delivery` and `haul_load` mutate state and move grain toward a payable ticket?
6. **Missed windows** — does `applyDeliveryWindowMisses` fire on an expired booking and change standing?
7. **Standing** — does `deliveryWindowStandingDelta` feed buyer terms the agent can observe next season?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `rankHaulDestinations` and `elevatorQueueThroughput` may be advisory reads that neither `schedule_delivery` nor `haul_load` consults, so slots, freight and queue wait never bind a booked haul. Specifically verify:

- `src/farmbench/tools/registry/logistics.ts#schedule_delivery` — does it enforce the cap and record a binding booking?
- `src/farmbench/tools/registry/logistics.ts#haul_load` — does it require a prior booking and charge freight?
- `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` — find its live callers; does it change the booked destination?
- `src/farmbench/tools/registry/logistics.ts#ELEVATOR_DAILY_BU_CAP` — is the constant the real limit on both tools?
- `src/farmbench/engine/elevator.ts#elevatorQueueThroughput` — does the computed wait reach state or a notice only?
- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` — are misses applied on the night path?
- `src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta` — is the standing change observable and priced?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit machinery purchasing or crew scheduling except where a haul directly changes them. The lens is whether the delivery slot, freight and queue mechanic is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/31-haul-booking-queue-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
