# Prompt: The delivery enforcement farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: a run-level seam turns spot sales into delivery-required; default runs may silently settle direct**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — market bids and the report day that a spot sale settles against.
- `lat.md/marketing-channels.md` — delivery-required versus deferred spot-sale paths.
- `lat.md/compliance-trade.md` — the trade-integrity reason a sale must be delivered.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a delivery-enforced spot sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this delivery-gated farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent runs one default `--seed 1` season and one with delivery enforcement enabled, calls `sell_spot` in each, and records whether cash required a completed booking and haul. It tries to settle without a booking and expects a rejection naming the enabling logistics tool. It does not use forwards, auctions or direct channels. The audit is not about whether the farm is broadly profitable; it is about whether delivery-required settlement is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does observation expose the run-level enforcement setting and whether the buyer requires delivery?
2. **Flag source** — where is `deliveryEnforcementEnabled` set, and what is its default in a plain `--seed 1` run?
3. **Sell branches** — do the `sell_spot` DELIVERY_REQUIRED and DEFERRED branches in markets-tool-sell-spot.ts both exist and route correctly?
4. **Booking dependency** — when required, does the sale refuse to settle until a logistics booking and haul exist?
5. **Settlement path** — does cash or a receivable post only at the delivered ticket, not at the offer?
6. **Default-run probe** — in the default run, does `sell_spot` silently settle direct and skip delivery entirely?
7. **Evidence** — compare cash, receivables and standing across the two runs to prove the seam changes outcomes.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `deliveryEnforcementEnabled` may default off, so the DELIVERY_REQUIRED branch of `sell_spot` is never evaluated and the default run silently settles direct. Specifically verify:

- `src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled` — find its live callers and the default the run uses.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` — trace both the DELIVERY_REQUIRED and DEFERRED branches.
- `src/farmbench/tools/registry/logistics.ts#schedule_delivery` — is the booking tool actually required by the enforced sale?
- `src/farmbench/tools/registry/logistics.ts#haul_load` — does the enforced sale require a completed haul?
- `src/farmbench/tools/registry/logistics.ts#settle_elevator` — is this the only settlement path when enforcement is on?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit queue throughput or freight calibration except where delivery enforcement changes them. The lens is whether the delivery-required gate is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
