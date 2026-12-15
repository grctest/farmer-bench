# Prompt: The report-day-announcement farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: four fixed report days with bounded price steps should give the agent a tradable announcement effect.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — the market report rhythm and how bounded steps are meant to move prices.
- `lat.md/information-programs.md` — report announcements, timing and what the agent is told in advance.
- `lat.md/marketing-channels.md` — how a sale and its realized proceeds settle through the public tool surface.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a report-day sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this announcement-timing farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches for the four fixed report days, reads the bounded step direction, and sells just after a favorable announcement instead of ignoring the calendar. It does not run livestock, agronomy or equipment programs — report-day timing is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether announcement-timed sale proceeds are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does a tool expose the four report days and the current phase clock before any sale is decided?
2. **Rhythm enabling** — does the `manage_markets action=enable` route call `enableMarketRhythm`, and is rhythm state on in a default `--seed 1` run?
3. **Report schedule** — does `MARKET_REPORTS` define exactly four fixed report days with bounded bands?
4. **Bounded step** — does `reportStepBps` produce a seeded step within the published band on each report day?
5. **Nightly advance** — does `advanceMarketRhythmNight` have a live caller during the 365-day loop, or is rhythm state optional and off by default?
6. **Finance path** — does `createFinanceSystem` settle the announcement-driven price change into a real cash or receivable effect?
7. **Caller-price rejection** — can the agent sell at the engine-derived post-report quote, with any forged caller price rejected?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic (the named suspect seam)?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** market-rhythm state is optional and off by default, so scheduled report days may never move a default run. Specifically verify:

- `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS`, `#reportStepBps`, `#advanceMarketRhythmNight` — are four bounded report steps actually applied on a live nightly path?
- `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` — is rhythm state enabled by default, or silently absent so default runs lose the effect (the named suspect seam)?
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` — does the post-report quote settle into real cash or a receivable?
- `src/farmbench/tools/registry/market-rhythm.ts` — is there a reachable tool action that enables and exposes the rhythm?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility, livestock or machinery except where a report-day sale directly changes them. The lens is whether the four-report-day announcement effect is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
