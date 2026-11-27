# Prompt: The limit-order-price-provenance farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: two documented price surfaces — limit/stop fills and catalog provenance for base prices — may both be dead.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/catalog-domains.md` — how base prices are supposed to carry catalog provenance.
- `lat.md/validity.md` — how to probe for a real limit/stop fill versus a notice-only action.
- `lat.md/events-markets.md` — how limit/stop orders are meant to fill against a live price path.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a provenance-backed limit-order sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this order-driven farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent places limit and stop orders, expects them to fill against the engine price path, and checks that the base price traces to a catalog source. It does not run agronomy or livestock — real fills with sourced prices are the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether limit/stop sale value is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does an observation tool expose limit/stop order tools and base prices with source attribution before any sale?
2. **Order placement** — does `place_limit_order` merely record intent and return a notice, with no cash (the named suspect seam)?
3. **Fill engine** — is there any live caller that fills a resting limit or stop order against the daily close?
4. **Base prices** — do `BASE_PRICES_CENTS` and `DEFAULT_PRICE_PROFILES` come from catalog provenance or hard-coded literals?
5. **Provenance registers** — do `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` actually back the quoted base prices, or are they dead data?
6. **Caller-price rejection** — is a caller-supplied limit or base price rejected in favour of the engine quote?
7. **Settlement** — if an order fills, does it post real cash or a receivable rather than only a notice?
8. **Settlement and evidence** — does a fixed-seed 365-day year show any fill landing in cash, receivables, NAV or buyer standing, or are both price surfaces cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** limit orders may record intent only and base prices may be untagged in both registers, leaving two documented surfaces dead. Specifically verify:

- `src/farmbench/tools/registry/markets.ts#place_limit_order` — is it notice-only and intent-recording with no cash, and is a fill engine wired (the named suspect seam)?
- `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS`, `#DEFAULT_PRICE_PROFILES` — are base prices hard-coded rather than sourced (the named suspect seam)?
- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` — is any provisional estimate actually used to quote base prices?
- `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` — do source records back the engine's base price literals with live callers?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit futures, options, fertility or livestock except where a limit/stop sale directly changes them. The lens is whether limit/stop fills and base-price provenance are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/limit-order-price-provenance-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
