# Prompt: The elevator settlement ticket farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: inspection defects, bin-mixing and dockage adjust the ticket; live path and published helper must agree**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — how buyer bids and the market report feed an elevator ticket.
- `lat.md/enterprise-economics.md` — the chain from standing crop to a graded, docked settlement.
- `lat.md/compliance-trade.md` — inspection, grading and documents the elevator relies on.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what an elevator-ticket sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this elevator-ticket farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent hauls a graded lot, inspects it for defects, books a delivery and calls `settle_elevator`, then recomputes the ticket independently to confirm defects, dockage and bin-mixing actually reduced cash. It rejects a displayed grade that does not change the posted amount. It does not sign forwards or sell direct. The audit is not about whether the farm is broadly profitable; it is about whether ticket-to-cash value is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — are lot moisture, dockage and defect flags visible in observation before a haul is booked?
2. **Inspection** — does `inspectionDefectReveal` fire on a defective lot and change the grade the elevator sees?
3. **Bin mixing** — does mixing lots with different qualities change the ticket grade or price, or is it cosmetic?
4. **Grade discount** — does `gradeDiscountFromPriceCents` agree numerically with the discount applied by the live ticket path?
5. **Ticket build** — is `buildSettlementTicket` called by the settle tool with the real lot, not a fabricated one?
6. **Settlement cents** — does `elevatorSettlementCents` match the ticket total posted to cash or receivables?
7. **Tool wiring** — is `settle_elevator` exposed and settled through the dispatcher rather than returning a notice?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `elevatorSettlementCents` and `gradeDiscountFromPriceCents` may be published calculators that the live `buildSettlementTicket`/`settle_elevator` path never calls, so inspection defects and dockage never reach cash. Specifically verify:

- `src/farmbench/engine/elevator.ts#buildSettlementTicket` — find its live callers and the fields it carries into settlement.
- `src/farmbench/engine/elevator.ts#elevatorSettlementCents` — confirm it matches the number the ticket actually pays.
- `src/farmbench/engine/elevator.ts#inspectionDefectReveal` — is the revealed defect consumed by a real downgrade?
- `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` — is this helper on the live settlement path?
- `src/farmbench/tools/registry/logistics.ts#settle_elevator` — is it exposed, reachable and settled through the dispatcher?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit drying physics, mycotoxin sampling or forward contracting except where an elevator sale directly changes them. The lens is whether the inspection-adjusted ticket is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/30-elevator-settlement-ticket-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
