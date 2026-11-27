# Prompt: The futures-margin-liquidation farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — how futures positions are opened, marked and closed through the public tool surface.
- `lat.md/finance.md` — how margin cash, P&L and NAV are accounted for.
- `lat.md/finance-night.md` — the nightly settlement that marks positions and posts cash.
- `lat.md/compliance-trade.md` — trade compliance and record-keeping for derivatives.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a margined futures sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this hedged farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent opens a futures position, posts initial margin, watches mark-to-market P&L, and survives or suffers a maintenance margin call and forced liquidation. It does not run livestock or equipment programs — balanced margin accounting is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether futures margin cash flows are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — can the agent see futures tools, margin balances and cash before opening a position?
2. **Position shape** — does `FuturesPosition` carry quantity, entry price and margin fields that settlement reads?
3. **Initial margin** — does `FUTURES_INITIAL_MARGIN_RATE` actually debit cash when a position opens via `buy_futures`?
4. **Mark-to-market** — does `futuresSettlementEntries` post a real P&L entry each night from the live close?
5. **Maintenance** — does `enforceFuturesMaintenance` trigger a margin call and forced `close_position` at the right threshold?
6. **Cash balance** — do margin debits, P&L credits and liquidation post equal and opposite cash so NAV stays balanced?
7. **Caller-price rejection** — is a caller-supplied entry or mark price rejected in favour of the engine close?
8. **Settlement and evidence** — does a fixed-seed 365-day year show margin, P&L and liquidation landing in cash, receivables, NAV or buyer standing, or is the book cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** maintenance enforcement may not post balanced P&L, so a forced liquidation could leave cash or margin unbalanced. Specifically verify:

- `src/farmbench/engine/markets.ts#FuturesPosition`, `#FUTURES_INITIAL_MARGIN_RATE` — do position fields and the margin rate drive a real cash debit?
- `src/farmbench/engine/market-system.ts#futuresSettlementEntries`, `#enforceFuturesMaintenance` — are P&L and liquidation posted with balanced cash on a live nightly path?
- `src/farmbench/tools/registry/markets.ts#buy_futures`, `#close_position` — are these dispatcher routes exposed and do they mutate real state?
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` — does the finance system actually receive the margin and P&L entries?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop marketing channels, fertility or livestock except where a margined futures sale directly changes them. The lens is whether futures margin, P&L and liquidation are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
