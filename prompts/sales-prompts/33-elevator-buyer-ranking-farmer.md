# Prompt: The elevator buyer ranking farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: offers ranked by net revenue with caller-supplied basis; competitor occupancy may not touch the queue or price**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — buyer bids, basis quotes and supply shocks that move offers.
- `lat.md/community-welfare.md` — competitor behaviour and buyer-standing effects.
- `lat.md/marketing-channels.md` — elevator alternatives, freight and net-revenue ranking.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a net-revenue ranked sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this buyer-ranking farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent enumerates buyer alternatives, tries to inject a caller-supplied basis, then relies on engine basis and freight to pick a destination, and checks that a competitor filling a slot changes queue or price. It confirms the top-ranked buyer is the one that actually receives grain and pays. It holds no co-op equity and signs no forwards. The audit is not about whether the farm is broadly profitable; it is about whether ranked buyer proceeds are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and market reads expose each buyer's basis, freight and occupancy before a sale?
2. **Alternatives** — does `elevatorBuyerAlternatives` have a live caller and rank on net revenue, not headline price?
3. **Basis rejection** — is a caller-supplied basis ignored in favour of the engine quote, with a clear rejection?
4. **Competitor occupancy** — does `createCompetitorSystem` change the queue or price when a rival fills capacity?
5. **Queue interaction** — does `elevatorQueueThroughput` feed into the ranking of a busy versus idle buyer?
6. **Rank tool** — is `rankHaulDestinations` exposed, reachable and actually used to choose the destination?
7. **Realized buyer** — does the grain go to the top-ranked buyer and the cash match the quoted net revenue?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `elevatorBuyerAlternatives` may be a pure ranking helper never called by the sale tool, so basis and competitor occupancy never change the chosen buyer or realized price. Specifically verify:

- `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` — find its live callers and confirm net-revenue ordering.
- `src/farmbench/engine/elevator.ts#elevatorQueueThroughput` — does occupancy actually change wait and price?
- `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` — is the ranking exposed and used by a dispatcher action?
- `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` — do competitor actions change the queue or the quoted basis?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit co-op patronage or general competitor welfare except where a buyer ranking directly changes them. The lens is whether net-revenue buyer ranking is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
